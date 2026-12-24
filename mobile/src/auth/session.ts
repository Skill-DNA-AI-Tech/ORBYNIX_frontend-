import * as SecureStore from 'expo-secure-store';
import type { ResolvedCard } from '@/types/api';

const SESSION_KEY = 'orbynix_workspace_session_v2';

export interface StoredSession {
  userId: string;
  email: string;
  displayName: string;
  role: string;
  department?: string | null;
  isSuperAdmin: boolean;
  companyName?: string | null;
  businessModel: string;
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
  allowedCards: ResolvedCard[];
  source: 'jwt' | 'workspace-config';
}

export async function loadSession(): Promise<StoredSession | null> {
  try {
    const raw = await SecureStore.getItemAsync(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredSession;
    if (!parsed || !parsed.accessToken || typeof parsed.expiresAt !== 'number') {
      await clearSession();
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function saveSession(session: StoredSession): Promise<void> {
  await SecureStore.setItemAsync(SESSION_KEY, JSON.stringify(session), {
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });
}

export async function clearSession(): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(SESSION_KEY);
  } catch {
    // Ignore cleanup errors
  }
}
