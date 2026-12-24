import * as SecureStore from 'expo-secure-store';

const SESSION_KEY = 'orbynix_workspace_session_v1';

export type WorkspaceRole = 'owner' | 'admin' | 'member' | 'viewer' | string;

export interface StoredSession {
  userId: string;
  email: string;
  displayName: string;
  role: WorkspaceRole;
  /**
   * Bearer JWT access token once Supabase Auth is enabled on the backend.
   * Null when running against the single-tenant workspace configuration.
   */
  accessToken: string | null;
  /** Unix epoch milliseconds when the local session expires. */
  expiresAt: number;
  source: 'workspace-config' | 'jwt';
}

export async function loadSession(): Promise<StoredSession | null> {
  try {
    const raw = await SecureStore.getItemAsync(SESSION_KEY);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw) as StoredSession;
    if (!parsed || typeof parsed.expiresAt !== 'number') {
      await clearSession();
      return null;
    }
    if (Date.now() >= parsed.expiresAt) {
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
    // Ignore storage deletion errors during sign-out cleanup
  }
}
