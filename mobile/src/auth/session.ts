import * as SecureStore from 'expo-secure-store';
import type { ResolvedCard } from '@/types/api';

/**
 * Hardware-encrypted chunked SecureStore session adapter.
 *
 * Expo SecureStore enforces a 2,048-byte limit per item on Android/iOS.
 * Storing a full Supabase JWT + refresh token + allowedCards[] in one key
 * risks truncation or write failure. We safely shard payloads into <=1,600-byte
 * chunks (well below the 2,048-byte cap) with a tiny metadata manifest.
 */
const SESSION_META_KEY = 'orbynix_session_v3_meta';
const SESSION_CHUNK_PREFIX = 'orbynix_session_v3_c_';
const LEGACY_KEYS = ['orbynix_workspace_session_v2', 'orbynix_workspace_session_v1'];
const MAX_CHUNK_SIZE = 1600;

const STORE_OPTIONS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
};

export interface StoredSession {
  userId: string;
  tenantId?: string | null;
  email: string;
  displayName: string;
  role: string;
  department?: string | null;
  isSuperAdmin: boolean;
  companyName?: string | null;
  companyStatus?: string | null;
  businessModel: string;
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
  allowedCards: ResolvedCard[];
  source: 'jwt';
}

interface SessionMeta {
  v: 3;
  chunks: number;
  updatedAt: number;
}

function splitChunks(input: string, size: number): string[] {
  const chunks: string[] = [];
  for (let i = 0; i < input.length; i += size) {
    chunks.push(input.slice(i, i + size));
  }
  return chunks;
}

async function deleteChunks(count: number): Promise<void> {
  const ops: Promise<void>[] = [];
  for (let i = 0; i < count; i += 1) {
    ops.push(
      SecureStore.deleteItemAsync(`${SESSION_CHUNK_PREFIX}${i}`).catch(() => {
        // Ignore missing chunk cleanup errors
      }),
    );
  }
  await Promise.all(ops);
}

export async function loadSession(): Promise<StoredSession | null> {
  try {
    const metaRaw = await SecureStore.getItemAsync(SESSION_META_KEY);
    if (!metaRaw) {
      return null;
    }

    const meta = JSON.parse(metaRaw) as Partial<SessionMeta>;
    if (meta.v !== 3 || typeof meta.chunks !== 'number' || meta.chunks <= 0) {
      await clearSession();
      return null;
    }

    const parts: string[] = [];
    for (let i = 0; i < meta.chunks; i += 1) {
      const part = await SecureStore.getItemAsync(`${SESSION_CHUNK_PREFIX}${i}`);
      if (part === null) {
        await clearSession();
        return null;
      }
      parts.push(part);
    }

    const parsed = JSON.parse(parts.join('')) as StoredSession;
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
  const serialized = JSON.stringify(session);
  const chunks = splitChunks(serialized, MAX_CHUNK_SIZE);

  // Read previous chunk count so we can clean up any leftover tail chunks.
  let previousCount = 0;
  try {
    const prevRaw = await SecureStore.getItemAsync(SESSION_META_KEY);
    if (prevRaw) {
      const prevMeta = JSON.parse(prevRaw) as Partial<SessionMeta>;
      if (typeof prevMeta.chunks === 'number' && prevMeta.chunks > 0) {
        previousCount = prevMeta.chunks;
      }
    }
  } catch {
    previousCount = 0;
  }

  for (let i = 0; i < chunks.length; i += 1) {
    await SecureStore.setItemAsync(`${SESSION_CHUNK_PREFIX}${i}`, chunks[i], STORE_OPTIONS);
  }

  const meta: SessionMeta = {
    v: 3,
    chunks: chunks.length,
    updatedAt: Date.now(),
  };
  await SecureStore.setItemAsync(SESSION_META_KEY, JSON.stringify(meta), STORE_OPTIONS);

  if (previousCount > chunks.length) {
    const tailOps: Promise<void>[] = [];
    for (let i = chunks.length; i < previousCount; i += 1) {
      tailOps.push(
        SecureStore.deleteItemAsync(`${SESSION_CHUNK_PREFIX}${i}`).catch(() => {}),
      );
    }
    await Promise.all(tailOps);
  }
}

export async function clearSession(): Promise<void> {
  try {
    const metaRaw = await SecureStore.getItemAsync(SESSION_META_KEY);
    if (metaRaw) {
      const meta = JSON.parse(metaRaw) as Partial<SessionMeta>;
      if (typeof meta.chunks === 'number' && meta.chunks > 0) {
        await deleteChunks(meta.chunks);
      }
    }
  } catch {
    // Ignore metadata parse errors; still attempt deleting known keys below
  }

  await Promise.all([
    SecureStore.deleteItemAsync(SESSION_META_KEY).catch(() => {}),
    ...LEGACY_KEYS.map((key) => SecureStore.deleteItemAsync(key).catch(() => {})),
  ]);
}
