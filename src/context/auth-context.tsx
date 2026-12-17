import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { PropsWithChildren } from 'react';

import { apiFetch, clearStoredToken, getStoredToken, responseError, saveTokenFromResponse, subscribeToUnauthorized } from '@/lib/api';

type AuthContextValue = {
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: PropsWithChildren) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const unsubscribe = subscribeToUnauthorized(() => setIsAuthenticated(false));
    const restoreSession = async () => {
      let token: string | null = null;
      try {
        token = await getStoredToken();
        if (!token) return;
        const response = await apiFetch('/auth/check');
        if (!response.ok) {
          if (response.status === 401) await clearStoredToken();
          else if (active) setIsAuthenticated(true);
          return;
        }
        if (active) setIsAuthenticated(true);
      } catch (error) {
        console.error('Could not restore the saved session:', error);
        if (active && token) setIsAuthenticated(true);
      } finally {
        if (active) setIsLoading(false);
      }
    };

    void restoreSession();
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const value = useMemo<AuthContextValue>(() => ({
    isAuthenticated,
    isLoading,
    async login(email, password) {
      const response = await apiFetch('/api/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      if (!response.ok) {
        throw new Error(await responseError(response, 'Login failed'));
      }
      await saveTokenFromResponse(response);
      setIsAuthenticated(true);
    },
    async logout() {
      await clearStoredToken();
      setIsAuthenticated(false);
    },
  }), [isAuthenticated, isLoading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider.');
  return context;
}
