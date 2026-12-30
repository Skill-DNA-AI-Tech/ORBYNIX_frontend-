import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { configureApiAuth } from '@/api/client';
import { orbynixApi } from '@/api/endpoints';
import { clearSession, loadSession, saveSession, type StoredSession } from '@/auth/session';
import { canAccessCard } from '@/lib/permissions';
import type { AuthSessionResponse, ResolvedCard } from '@/types/api';

interface AuthContextValue {
  session: StoredSession | null;
  loading: boolean;
  lastSyncedAt: number | null;
  expiredNotice: string | null;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (payload: {
    email: string;
    password: string;
    full_name: string;
    company_name: string;
    business_model: string;
  }) => Promise<void>;
  signOut: (reason?: string) => Promise<void>;
  clearExpiredNotice: () => void;
  refreshProfile: () => Promise<void>;
  clearCacheAndSync: () => Promise<void>;
  canAccess: (key: string, action?: 'view' | 'create' | 'edit' | 'delete') => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<StoredSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null);
  const [expiredNotice, setExpiredNotice] = useState<string | null>(null);
  const sessionRef = useRef<StoredSession | null>(null);

  useEffect(() => {
    sessionRef.current = session;
  }, [session]);

  const signOut = useCallback(async (reason?: string) => {
    try {
      if (sessionRef.current?.accessToken) {
        await orbynixApi.logout();
      }
    } catch {
      // Ignore upstream errors
    }
    await clearSession();
    setSession(null);
    sessionRef.current = null;
    setLastSyncedAt(null);
    if (reason) setExpiredNotice(reason);
  }, []);

  const hydrateFromAuthResponse = useCallback(async (auth: AuthSessionResponse) => {
    const base: StoredSession = {
      userId: auth.user_id,
      tenantId: null,
      email: auth.email,
      displayName: auth.display_name,
      role: 'member',
      isSuperAdmin: auth.is_super_admin,
      businessModel: 'corporate_office',
      accessToken: auth.access_token,
      refreshToken: auth.refresh_token,
      expiresAt: auth.expires_at ? auth.expires_at * 1000 : Date.now() + auth.expires_in * 1000,
      allowedCards: [],
      source: 'jwt',
    };
    sessionRef.current = base;
    await saveSession(base);

    let me;
    try {
      me = await orbynixApi.me();
    } catch (err) {
      await clearSession();
      sessionRef.current = null;
      throw err;
    }

    const enriched: StoredSession = {
      ...base,
      userId: me.user_id,
      tenantId: me.tenant?.tenant_id ?? null,
      email: me.email || base.email,
      displayName: me.display_name,
      role: me.role,
      department: me.department,
      isSuperAdmin: Boolean(me.is_super_admin),
      companyName: me.company_name,
      companyStatus: me.company_status,
      businessModel: me.business_model || 'corporate_office',
      allowedCards: (me.allowed_cards || []) as ResolvedCard[],
    };
    sessionRef.current = enriched;
    await saveSession(enriched);
    setSession(enriched);
    setLastSyncedAt(Date.now());
  }, []);

  const tryRefreshToken = useCallback(async (): Promise<boolean> => {
    const current = sessionRef.current;
    if (!current?.refreshToken) return false;
    try {
      const refreshed = await orbynixApi.refresh(current.refreshToken);
      await hydrateFromAuthResponse(refreshed);
      return true;
    } catch {
      return false;
    }
  }, [hydrateFromAuthResponse]);

  const refreshProfile = useCallback(async () => {
    const current = sessionRef.current;
    if (!current) return;
    try {
      const me = await orbynixApi.me();
      const nextTenantId = me.tenant?.tenant_id ?? null;
      const updated: StoredSession = {
        ...current,
        userId: me.user_id,
        tenantId: nextTenantId,
        email: me.email || current.email,
        displayName: me.display_name,
        role: me.role,
        department: me.department,
        isSuperAdmin: Boolean(me.is_super_admin),
        companyName: me.company_name,
        companyStatus: me.company_status,
        businessModel: me.business_model || current.businessModel,
        allowedCards: (me.allowed_cards || []) as ResolvedCard[],
      };
      sessionRef.current = updated;
      await saveSession(updated);
      setSession(updated);
      setLastSyncedAt(Date.now());
    } catch {
      // Let single-flight 401 handler trigger signOut if refresh also fails;
      // keep cached session when offline so user sees graceful offline banner.
    }
  }, []);

  const clearCacheAndSync = useCallback(async () => {
    const current = sessionRef.current;
    if (!current) return;
    await clearSession();
    const cleanBase: StoredSession = {
      ...current,
      allowedCards: [],
    };
    sessionRef.current = cleanBase;
    await saveSession(cleanBase);
    await refreshProfile();
  }, [refreshProfile]);

  useEffect(() => {
    configureApiAuth({
      getAccessToken: () => sessionRef.current?.accessToken ?? null,
      onRefreshToken: tryRefreshToken,
      onUnauthorized: () => {
        void signOut('Your session has expired. Please sign in again.');
      },
    });
  }, [signOut, tryRefreshToken]);

  useEffect(() => {
    let active = true;
    loadSession()
      .then(async (stored) => {
        if (!active || !stored) return;
        sessionRef.current = stored;
        if (Date.now() >= stored.expiresAt && stored.refreshToken) {
          try {
            const refreshed = await orbynixApi.refresh(stored.refreshToken);
            if (active) await hydrateFromAuthResponse(refreshed);
            return;
          } catch {
            await clearSession();
            return;
          }
        }
        if (active) {
          setSession(stored);
          void refreshProfile();
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [hydrateFromAuthResponse, refreshProfile]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      setExpiredNotice(null);
      const auth = await orbynixApi.login(email.trim().toLowerCase(), password);
      await hydrateFromAuthResponse(auth);
    },
    [hydrateFromAuthResponse],
  );

  const signUp = useCallback(
    async (payload: {
      email: string;
      password: string;
      full_name: string;
      company_name: string;
      business_model: string;
    }) => {
      setExpiredNotice(null);
      const auth = await orbynixApi.signup({
        ...payload,
        email: payload.email.trim().toLowerCase(),
      });
      await hydrateFromAuthResponse(auth);
    },
    [hydrateFromAuthResponse],
  );

  const clearExpiredNotice = useCallback(() => setExpiredNotice(null), []);

  const canAccess = useCallback(
    (key: string, action: 'view' | 'create' | 'edit' | 'delete' = 'view') =>
      canAccessCard(session?.allowedCards, key, action),
    [session?.allowedCards],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      loading,
      lastSyncedAt,
      expiredNotice,
      signIn,
      signUp,
      signOut,
      clearExpiredNotice,
      refreshProfile,
      clearCacheAndSync,
      canAccess,
    }),
    [
      session,
      loading,
      lastSyncedAt,
      expiredNotice,
      signIn,
      signUp,
      signOut,
      clearExpiredNotice,
      refreshProfile,
      clearCacheAndSync,
      canAccess,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}

export function initialsFromName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'OR';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
