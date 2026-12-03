import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { registerApiAuthHandlers } from '@/src/services/apiClient';
import { nexobitesApi } from '@/src/services/nexobitesApi';
import type { AdminRole, AuthSession } from '@/src/types';

const SESSION_STORAGE_KEY = 'veyra_admin_session_v1';

interface AuthContextValue {
  session: AuthSession | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string, role?: AdminRole) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function loadStoredSession(): AuthSession | null {
  try {
    const raw = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthSession;
    if (new Date(parsed.expiresAt).getTime() <= Date.now()) {
      window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(() => loadStoredSession());
  const sessionRef = useRef<AuthSession | null>(session);
  sessionRef.current = session;
  const [isLoading, setIsLoading] = useState(false);

  const handleUnauthorized = useCallback(() => {
    window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
    sessionRef.current = null;
    setSession(null);
  }, []);

  useEffect(() => {
    registerApiAuthHandlers(() => sessionRef.current?.token ?? loadStoredSession()?.token ?? null, handleUnauthorized);
  }, [handleUnauthorized]);

  const login = useCallback(async (email: string, password: string, sandboxRole?: AdminRole) => {
    setIsLoading(true);
    try {
      const nextSession = await nexobitesApi.login(email, password, sandboxRole);
      window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(nextSession));
      sessionRef.current = nextSession;
      registerApiAuthHandlers(() => sessionRef.current?.token ?? loadStoredSession()?.token ?? null, handleUnauthorized);
      setSession(nextSession);
    } finally {
      setIsLoading(false);
    }
  }, [handleUnauthorized]);

  const logout = useCallback(async () => {
    try {
      await nexobitesApi.logout();
    } catch {
      // Clear local session regardless of remote logout error
    } finally {
      window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
      setSession(null);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        session,
        isAuthenticated: Boolean(session),
        isLoading,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
