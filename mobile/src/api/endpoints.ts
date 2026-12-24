import { apiRequest } from '@/api/client';
import { VERSION_CHECK_URL } from '@/config/env';
import type {
  CalendarEvent,
  Channel,
  CollectionResponse,
  Customer,
  HealthResponse,
  Integration,
  MeResponse,
  Message,
  MessageCreate,
  OverviewResponse,
  Task,
  VersionManifest,
  Workspace,
} from '@/types/api';

// Live endpoints wired to the same FastAPI backend as the website.
export const orbynixApi = {
  health: (signal?: AbortSignal) => apiRequest<HealthResponse>('/health', { signal }),

  overview: (signal?: AbortSignal) =>
    apiRequest<OverviewResponse>('/api/v1/overview', { signal }),

  customers: (signal?: AbortSignal) =>
    apiRequest<CollectionResponse<Customer>>('/api/v1/customers', { signal }),

  tasks: (signal?: AbortSignal) =>
    apiRequest<CollectionResponse<Task>>('/api/v1/tasks', { signal }),

  me: (signal?: AbortSignal) => apiRequest<MeResponse>('/api/v1/me', { signal }),

  workspace: (signal?: AbortSignal) =>
    apiRequest<Workspace>('/api/v1/workspace', { signal }),

  channels: (signal?: AbortSignal) =>
    apiRequest<CollectionResponse<Channel>>('/api/v1/channels', { signal }),

  channelMessages: (channelId: string, signal?: AbortSignal) =>
    apiRequest<CollectionResponse<Message>>(
      `/api/v1/channels/${encodeURIComponent(channelId)}/messages`,
      { signal },
    ),

  createChannelMessage: (channelId: string, payload: MessageCreate, signal?: AbortSignal) =>
    apiRequest<Message>(`/api/v1/channels/${encodeURIComponent(channelId)}/messages`, {
      method: 'POST',
      body: payload,
      signal,
    }),

  calendarEvents: (signal?: AbortSignal) =>
    apiRequest<CollectionResponse<CalendarEvent>>('/api/v1/calendar/events', { signal }),

  integrations: (signal?: AbortSignal) =>
    apiRequest<CollectionResponse<Integration>>('/api/v1/integrations', { signal }),
};

/**
 * Fetches `/version.json` from the deployed website to check for APK updates.
 * Never throws; returns null when SITE_URL is unset or unreachable.
 */
export async function fetchVersionManifest(signal?: AbortSignal): Promise<VersionManifest | null> {
  if (!VERSION_CHECK_URL) {
    return null;
  }
  try {
    const response = await fetch(`${VERSION_CHECK_URL}?t=${Date.now()}`, {
      method: 'GET',
      headers: { Accept: 'application/json', 'Cache-Control': 'no-cache' },
      signal,
    });
    if (!response.ok) {
      return null;
    }
    const payload = (await response.json()) as Partial<VersionManifest>;
    if (
      typeof payload.latestVersionCode !== 'number' ||
      typeof payload.latestVersionName !== 'string'
    ) {
      return null;
    }
    return {
      latestVersionName: payload.latestVersionName,
      latestVersionCode: payload.latestVersionCode,
      minSupportedVersionCode:
        typeof payload.minSupportedVersionCode === 'number'
          ? payload.minSupportedVersionCode
          : 1,
      apkUrl: typeof payload.apkUrl === 'string' ? payload.apkUrl : '',
      sha256: typeof payload.sha256 === 'string' ? payload.sha256 : '',
      fileSizeMb: typeof payload.fileSizeMb === 'number' ? payload.fileSizeMb : 0,
      releaseDate: typeof payload.releaseDate === 'string' ? payload.releaseDate : '',
      releaseNotes: Array.isArray(payload.releaseNotes)
        ? payload.releaseNotes.filter((n): n is string => typeof n === 'string')
        : [],
    };
  } catch {
    return null;
  }
}
