'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

export const API_BASE_URL = (
  process.env.VITE_API_BASE_URL ||
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  ''
).replace(/\/+$/, '');

const TOKEN_STORAGE_KEY = 'orbynix_auth_tokens_v1';

export type StoredTokens = {
  access_token: string;
  refresh_token: string;
  expires_at?: number | null;
};

export type ResolvedCard = {
  key: string;
  title: string;
  description: string;
  category: string;
  route_web: string;
  route_mobile: string;
  sort_order: number;
  is_enabled: boolean;
  can_view: boolean;
  can_create: boolean;
  can_edit: boolean;
  can_delete: boolean;
};

export type MeProfile = {
  user_id: string;
  email: string;
  display_name: string;
  role: string;
  department?: string | null;
  is_super_admin: boolean;
  company_name?: string | null;
  company_status?: string | null;
  business_model: string;
  tenant?: { tenant_id: string; is_demo: boolean; source: string } | null;
  allowed_cards: ResolvedCard[];
};

function readTokens(): StoredTokens | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredTokens;
    return parsed?.access_token ? parsed : null;
  } catch {
    return null;
  }
}

function writeTokens(tokens: StoredTokens | null) {
  if (typeof window === 'undefined') return;
  try {
    if (!tokens) {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    } else {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, JSON.stringify(tokens));
    }
  } catch {
    // Ignore storage errors in private browsing
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
  retry = true,
): Promise<T> {
  if (!API_BASE_URL) {
    throw new Error('Production API URL is not configured.');
  }
  const tokens = readTokens();
  const headers = new Headers(options.headers || {});
  headers.set('Accept', 'application/json');
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (tokens?.access_token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${tokens.access_token}`);
  }

  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
      cache: 'no-store',
    });
  } catch {
    throw new Error(
      `Cannot reach API (${API_BASE_URL}). Check that this website URL is listed in Render ORBYNIX_CORS_ORIGINS (no trailing slash) and the backend is running.`,
    );
  }

  if (res.status === 401 && retry && tokens?.refresh_token && !path.startsWith('/api/v1/auth/')) {
    const refreshRes = await fetch(`${API_BASE_URL}/api/v1/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: tokens.refresh_token }),
    });
    if (refreshRes.ok) {
      const refreshed = (await refreshRes.json()) as StoredTokens;
      writeTokens({
        access_token: refreshed.access_token,
        refresh_token: refreshed.refresh_token,
        expires_at: refreshed.expires_at ?? null,
      });
      return apiFetch<T>(path, options, false);
    }
    writeTokens(null);
  }

  if (!res.ok) {
    let message = `${path} returned ${res.status}`;
    try {
      const payload = (await res.json()) as { detail?: string; error?: { message?: string } };
      message = payload?.error?.message || payload?.detail || message;
    } catch {
      // Keep status message
    }
    const err = new Error(message) as Error & { status?: number };
    err.status = res.status;
    throw err;
  }

  if (res.status === 204) {
    return undefined as T;
  }
  return res.json() as Promise<T>;
}

export async function apiFetchText(
  path: string,
  options: RequestInit = {},
  retry = true,
): Promise<string> {
  if (!API_BASE_URL) {
    throw new Error('Production API URL is not configured.');
  }
  const tokens = readTokens();
  const headers = new Headers(options.headers || {});
  if (tokens?.access_token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${tokens.access_token}`);
  }
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
    cache: 'no-store',
  });
  if (res.status === 401 && retry && tokens?.refresh_token && !path.startsWith('/api/v1/auth/')) {
    const refreshRes = await fetch(`${API_BASE_URL}/api/v1/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: tokens.refresh_token }),
    });
    if (refreshRes.ok) {
      const refreshed = (await refreshRes.json()) as StoredTokens;
      writeTokens({
        access_token: refreshed.access_token,
        refresh_token: refreshed.refresh_token,
        expires_at: refreshed.expires_at ?? null,
      });
      return apiFetchText(path, options, false);
    }
    writeTokens(null);
  }
  if (!res.ok) {
    throw new Error(`${path} returned ${res.status}`);
  }
  return res.text();
}

type AuthContextValue = {
  profile: MeProfile | null;
  loading: boolean;
  authError: string | null;
  needsOnboarding: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (payload: {
    email: string;
    password: string;
    full_name: string;
    company_name: string;
    business_model: string;
  }) => Promise<void>;
  bootstrapWorkspace: (payload: {
    company_name: string;
    full_name?: string;
    business_model?: string;
  }) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: (throwOnError?: boolean) => Promise<void>;
  getCard: (key: string) => ResolvedCard | undefined;
  canAccess: (key: string, action?: 'view' | 'create' | 'edit' | 'delete') => boolean;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [profile, setProfile] = useState<MeProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [needsOnboarding, setNeedsOnboarding] = useState(false);
  const mountedRef = useRef(true);

  const refreshProfile = useCallback(async (throwOnError = false) => {
    const tokens = readTokens();
    if (!tokens?.access_token || !API_BASE_URL) {
      if (mountedRef.current) {
        setProfile(null);
        setNeedsOnboarding(false);
      }
      return;
    }
    try {
      const me = await apiFetch<MeProfile>('/api/v1/me');
      if (mountedRef.current) {
        setProfile(me);
        setAuthError(null);
        setNeedsOnboarding(false);
      }
    } catch (err) {
      const status = (err as { status?: number })?.status;
      const message = err instanceof Error ? err.message : 'Unable to verify session';
      // Keep the valid Supabase token when the user simply needs to create their workspace!
      if (status === 403 && message.toLowerCase().includes('no active company workspace membership')) {
        if (mountedRef.current) {
          setProfile(null);
          setNeedsOnboarding(true);
          setAuthError(message);
        }
        if (throwOnError) throw err;
        return;
      }
      writeTokens(null);
      if (mountedRef.current) {
        setProfile(null);
        setNeedsOnboarding(false);
        setAuthError(message);
      }
      if (throwOnError) {
        throw err;
      }
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    void refreshProfile(false).finally(() => {
      if (mountedRef.current) setLoading(false);
    });
    return () => {
      mountedRef.current = false;
    };
  }, [refreshProfile]);

  const login = useCallback(
    async (email: string, password: string) => {
      setAuthError(null);
      setNeedsOnboarding(false);
      const session = await apiFetch<StoredTokens>('/api/v1/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      writeTokens({
        access_token: session.access_token,
        refresh_token: session.refresh_token,
        expires_at: session.expires_at ?? null,
      });
      await refreshProfile(true);
    },
    [refreshProfile],
  );

  const signup = useCallback(
    async (payload: {
      email: string;
      password: string;
      full_name: string;
      company_name: string;
      business_model: string;
    }) => {
      setAuthError(null);
      setNeedsOnboarding(false);
      const session = await apiFetch<StoredTokens>('/api/v1/auth/signup', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      writeTokens({
        access_token: session.access_token,
        refresh_token: session.refresh_token,
        expires_at: session.expires_at ?? null,
      });
      await refreshProfile(true);
    },
    [refreshProfile],
  );

  const bootstrapWorkspace = useCallback(
    async (payload: { company_name: string; full_name?: string; business_model?: string }) => {
      setAuthError(null);
      const me = await apiFetch<MeProfile>('/api/v1/auth/bootstrap-workspace', {
        method: 'POST',
        body: JSON.stringify({
          company_name: payload.company_name.trim(),
          full_name: payload.full_name?.trim() || undefined,
          business_model: payload.business_model || 'corporate_office',
        }),
      });
      if (mountedRef.current) {
        setProfile(me);
        setNeedsOnboarding(false);
        setAuthError(null);
      }
    },
    [],
  );

  const logout = useCallback(async () => {
    try {
      if (readTokens()?.access_token) {
        await apiFetch('/api/v1/auth/logout', { method: 'POST' }, false);
      }
    } catch {
      // Clear local session regardless
    }
    writeTokens(null);
    setProfile(null);
    setAuthError(null);
    setNeedsOnboarding(false);
  }, []);

  const getCard = useCallback(
    (key: string) => profile?.allowed_cards.find((c) => c.key === key),
    [profile],
  );

  const canAccess = useCallback(
    (key: string, action: 'view' | 'create' | 'edit' | 'delete' = 'view') => {
      const card = profile?.allowed_cards.find((c) => c.key === key);
      if (!card || !card.is_enabled) return false;
      if (action === 'create') return card.can_create;
      if (action === 'edit') return card.can_edit;
      if (action === 'delete') return card.can_delete;
      return card.can_view;
    },
    [profile],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      profile,
      loading,
      authError,
      needsOnboarding,
      isAuthenticated: Boolean(profile),
      login,
      signup,
      bootstrapWorkspace,
      logout,
      refreshProfile,
      getCard,
      canAccess,
    }),
    [profile, loading, authError, needsOnboarding, login, signup, bootstrapWorkspace, logout, refreshProfile, getCard, canAccess],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
