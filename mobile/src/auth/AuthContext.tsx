import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { configureApiAuth } from '@/api/client';
import { orbynixApi } from '@/api/endpoints';
import { clearSession, loadSession, saveSession, type StoredSession } from '@/auth/session';

interface AuthContextValue {
  session: StoredSession | null;
  loading: boolean;
  expiredNotice: string | null;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: (reason?: string) => Promise<void>;
  clearExpiredNotice: () => void;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

// Default local session TTL: 24 hours (replaced by JWT `exp` once Supabase Auth is wired)
const WORKSPACE_SESSION_TTL_MS = 24 * 60 * 60 * 1000;

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<StoredSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [expiredNotice, setExpiredNotice] = useState<string | null>(null);
  const sessionRef = useRef<StoredSession | null>(null);

  useEffect(() => {
    sessionRef.current = session;
  }, [session]);

  const signOut = useCallback(async (reason?: string) => {
    await clearSession();
    setSession(null);
    sessionRef.current = null;
    if (reason) {
      setExpiredNotice(reason);
    }
  }, []);

  useEffect(() => {
    configureApiAuth({
      getAccessToken: () => sessionRef.current?.accessToken ?? null,
      onUnauthorized: () => {
        void signOut('Your session has expired. Please sign in again.');
      },
    });
  }, [signOut]);

  useEffect(() => {
    let active = true;
    loadSession()
      .then((stored) => {
        if (!active) return;
        setSession(stored);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Auto-check session expiry while app stays open
  useEffect(() => {
    if (!session) return;
    const remaining = session.expiresAt - Date.now();
    if (remaining <= 0) {
      void signOut('Your session has expired. Please sign in again.');
      return;
    }
    const timer = setTimeout(() => {
      void signOut('Your session has expired. Please sign in again.');
    }, Math.min(remaining, 2_147_483_647));
    return () => clearTimeout(timer);
  }, [session, signOut]);

  const refreshProfile = useCallback(async () => {
    const current = sessionRef.current;
    if (!current) return;
    try {
      const me = await orbynixApi.me();
      const updated: StoredSession = {
        ...current,
        userId: me.user_id,
        displayName: me.display_name,
        role: me.role,
      };
      await saveSession(updated);
      setSession(updated);
    } catch {
      // Keep cached session if offline
    }
  }, []);

  const signIn = useCallback(async (email: string, _password: string) => {
    setExpiredNotice(null);
    const cleanEmail = email.trim() || 'owner@orbynix.app';

    // TODO: LIVE API — Exchange email/password for a Supabase JWT once production auth endpoint is enabled.
    // Until then, mirror the website's workspace access flow and enrich with live GET /api/v1/me when reachable.
    let displayName = cleanEmail.split('@')[0]?.replace(/[._-]/g, ' ') || 'Workspace User';
    displayName = displayName
      .split(' ')
      .filter(Boolean)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ');
    let userId = 'orbynix-workspace-user';
    let role = 'owner';

    try {
      const me = await orbynixApi.me();
      userId = me.user_id;
      displayName = me.display_name;
      role = me.role;
    } catch {
      // Allow entering workspace when API is temporarily offline, mirroring website LoginPage -> '/'
    }

    const nextSession: StoredSession = {
      userId,
      email: cleanEmail,
      displayName,
      role,
      accessToken: null,
      expiresAt: Date.now() + WORKSPACE_SESSION_TTL_MS,
      source: 'workspace-config',
    };

    await saveSession(nextSession);
    setSession(nextSession);
  }, []);

  const clearExpiredNotice = useCallback(() => setExpiredNotice(null), []);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      loading,
      expiredNotice,
      signIn,
      signOut,
      clearExpiredNotice,
      refreshProfile,
    }),
    [session, loading, expiredNotice, signIn, signOut, clearExpiredNotice, refreshProfile],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside <AuthProvider>');
  }
  return ctx;
}

export function initialsFromName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'OR';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
