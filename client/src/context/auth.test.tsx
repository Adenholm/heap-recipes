import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AuthContext, ProtectedRoute } from './auth';

describe('admin routes', () => {
  it('redirects regular users away from management pages', () => {
    render(
      <MemoryRouter initialEntries={['/add-recipe']}>
        <AuthContext.Provider value={{
          token: 'token',
          user: { id: 1, username: 'user', role: 'User' },
          isLoading: false,
          isAuthenticated: true,
          isAdmin: false,
          onLogin: vi.fn(),
          onLogout: vi.fn(),
          onRegister: vi.fn(),
          onUpdateAccount: vi.fn(),
        }}>
          <Routes>
            <Route
              path="/add-recipe"
              element={<ProtectedRoute adminOnly><p>Management page</p></ProtectedRoute>}
            />
            <Route path="/" element={<p>Home page</p>} />
          </Routes>
        </AuthContext.Provider>
      </MemoryRouter>,
    );

    expect(screen.getByText('Home page')).toBeVisible();
    expect(screen.queryByText('Management page')).not.toBeInTheDocument();
  });
});
