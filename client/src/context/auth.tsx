import { createContext, useContext, useEffect, useState } from "react";
import { isAxiosError } from "axios";
import api from "@/service/apiClient";
import { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";

interface AuthContextType {
  token: string | null;
  user: AuthUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  isAdmin: boolean;
  onLogin: (email: string, password: string) => Promise<void>;
  onLogout: () => void;
  onRegister: (email: string, password: string) => Promise<void>;
  onUpdateAccount: (username: string, currentPassword: string, newPassword: string | null) => Promise<void>;
}

export interface AuthUser {
  id: number;
  username: string;
  role: string | null;
}

export const AuthContext = createContext<AuthContextType>(null!);


export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const initializeAuth = async() => {
      const storedToken = localStorage.getItem('token');
      if (!storedToken) {
        setIsLoading(false);
        return;
      }

      try {
        const response = await api.get<AuthUser>('/auth/me', {
          headers: { Authorization: `Bearer ${storedToken}` },
        });
        setToken(storedToken);
        setUser(response.data);
      } catch (error) {
        if (isAxiosError(error) && error.response?.status === 401) {
          localStorage.removeItem('token');
        } else {
          console.error('Unable to restore authentication session', error);
        }
      } finally {
        setIsLoading(false);
      }
    }
    initializeAuth();
  }, []);

  useEffect(() => {
    if (token) {
      api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    } else {
      delete api.defaults.headers.common['Authorization'];
    }
  }, [token]);

  const handleLogin = async (username: string, password: string): Promise<void> => {
    const { data } = await api.post('/auth/login', { username, password });
    const userResponse = await api.get<AuthUser>('/auth/me', {
      headers: { Authorization: `Bearer ${data.token}` },
    });
    localStorage.setItem('token', data.token);
    setToken(data.token);
    setUser(userResponse.data);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
  };

  const handleRegister = async (email: string, password: string) => {
    await api.post('/auth/register', { email, password });
  };

  const handleUpdateAccount = async (username: string, currentPassword: string, newPassword: string | null) => {
    const { data } = await api.put<{ token: string }>('/auth/me', { username, currentPassword, newPassword });
    localStorage.setItem('token', data.token);
    setToken(data.token);
  };

  const value = {
    token,
    user,
    isLoading,
    isAuthenticated: !!token,
    isAdmin: user?.role === 'Admin',
    onLogin: handleLogin,
    onLogout: handleLogout,
    onRegister: handleRegister,
    onUpdateAccount: handleUpdateAccount,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

interface ProtectedRouteProps {
  children: ReactNode;
  adminOnly?: boolean;
}

export function ProtectedRoute({ children, adminOnly = false }: ProtectedRouteProps) {
  const auth = useContext(AuthContext);
  const location = useLocation();

  if (!auth) {
    throw new Error('ProtectedRoute must be used within an AuthProvider');
  }

  if (auth.isLoading) {
    return null;
  }

  if (!auth.isAuthenticated || (adminOnly && !auth.isAdmin)) {
    return <Navigate to="/" replace state={{ from: location }} />;
  }

  return <>{children}</>;
}

export function AdminRoute({ children }: ProtectedRouteProps) {
  const auth = useContext(AuthContext);
  const location = useLocation();

  if (!auth) {
    throw new Error('AdminRoute must be used within an AuthProvider');
  }

  if (auth.isLoading) {
    return null;
  }

  if (!auth.isAuthenticated) {
    return <Navigate to="/" replace state={{ from: location }} />;
  }

  if (auth.user?.role !== 'Admin') {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}