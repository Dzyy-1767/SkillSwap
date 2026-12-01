/**
 * AuthContext - manages authentication state only.
 * Extracted from AppContext for focused responsibility.
 */
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { authService, type AuthUser } from '@/services/authService';
import { observeAuthAppState } from '@/services/supabase';

type AuthContextValue = {
  authUser: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const authUserId = useRef<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const isAuthenticated = Boolean(authUser);

  const applyAuthUser = useCallback((user: AuthUser | null) => {
    const nextId = user?.id ?? null;
    if (authUserId.current !== nextId) {
      authUserId.current = nextId;
    }
    setAuthUser(user);
  }, []);

  useEffect(() => {
    let mounted = true;
    const stopAppState = observeAuthAppState();
    const unsubscribe = authService.onAuthChange((user) => {
      if (mounted) applyAuthUser(user);
    });
    void authService.getSession()
      .then((user) => { if (mounted) applyAuthUser(user); })
      .catch(() => { if (mounted) applyAuthUser(null); })
      .finally(() => { if (mounted) setIsLoading(false); });
    return () => { mounted = false; unsubscribe(); stopAppState(); };
  }, [applyAuthUser]);

  const logout = useCallback(async () => {
    await authService.logout();
    setAuthUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ authUser, isAuthenticated, isLoading, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
