import { createContext, useContext, useEffect, useState } from "react";
import api from "@/service/apiClient";
import { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";

interface AuthContextType {
  token: string | null;
  role: string | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  onLogin: (email: string, password: string) => Promise<void>;
  onLogout: () => void;
  onRegister: (email: string, password: string) => Promise<void>;
  onUpdateAccount: (username: string, currentPassword: string, newPassword: string | null) => Promise<void>;
}

export const AuthContext = createContext<AuthContextType>(null!);


export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [token, setToken] = useState<string | null>(null);
  const [role, setRole] = useState<string | null>(null);

  useEffect(() => {
    const initializeAuth = async() => {
      const storedToken = localStorage.getItem('token');
      if (!storedToken) return;

      const response = await api.get<{ role: string | null }>('/auth/me');
      if (response.status !== 200) {
        localStorage.removeItem('token');
        return;
      }

      setToken(storedToken);
      setRole(response.data.role);
      api.defaults.headers.common['Authorization'] = `Bearer ${storedToken}`;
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
    localStorage.setItem('token', data.token);
    const user = await api.get<{ role: string | null }>('/auth/me');
    setToken(data.token);
    setRole(user.data.role);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    setToken(null);
    setRole(null);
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
    role,
    isAuthenticated: !!token,
    isAdmin: role === 'Admin',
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

  if (!auth.isAuthenticated || (adminOnly && !auth.isAdmin)) {
    return <Navigate to="/" replace state={{ from: location }} />;
  }

  return <>{children}</>;
}