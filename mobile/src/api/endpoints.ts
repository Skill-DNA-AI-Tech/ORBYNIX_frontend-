import { apiRequest } from '@/api/client';
import { API_BASE_URL, VERSION_CHECK_URL } from '@/config/env';
import type {
  ActionableOverviewResponse,
  AuthSessionResponse,
  CalendarEvent,
  CalendarEventCreate,
  Channel,
  ChannelCreate,
  CollectionResponse,
  Customer,
  CustomerCreate,
  CustomerUpdate,
  Defect,
  DefectCreate,
  DefectUpdate,
  HealthResponse,
  Integration,
  MeResponse,
  Message,
  MessageCreate,
  OverviewResponse,
  Task,
  TaskCreate,
  TaskUpdate,
  TeamMember,
  TeamMemberInviteRequest,
  TeamMemberUpdateRequest,
  VersionManifest,
  Workspace,
} from '@/types/api';

export const orbynixApi = {
  health: (signal?: AbortSignal) => apiRequest<HealthResponse>('/health', { signal }),

  login: (email: string, password: string) =>
    apiRequest<AuthSessionResponse>('/api/v1/auth/login', {
      method: 'POST',
      body: { email, password },
    }),

  signup: (payload: {
    email: string;
    password: string;
    full_name: string;
    company_name: string;
    business_model: string;
  }) =>
    apiRequest<AuthSessionResponse>('/api/v1/auth/signup', {
      method: 'POST',
      body: payload,
    }),

  refresh: (refresh_token: string) =>
    apiRequest<AuthSessionResponse>('/api/v1/auth/refresh', {
      method: 'POST',
      body: { refresh_token },
    }),

  logout: () => apiRequest<void>('/api/v1/auth/logout', { method: 'POST' }),

  forgotPassword: (email: string, redirect_to?: string | null) =>
    apiRequest<{ message: string }>('/api/v1/auth/forgot-password', {
      method: 'POST',
      body: { email, redirect_to: redirect_to || null },
    }),

  overview: (signal?: AbortSignal) => apiRequest<OverviewResponse>('/api/v1/overview', { signal }),
  actionableOverview: (signal?: AbortSignal) =>
    apiRequest<ActionableOverviewResponse>('/api/v1/overview/actionable', { signal }),

  customers: (signal?: AbortSignal) =>
    apiRequest<CollectionResponse<Customer>>('/api/v1/customers', { signal }),
  createCustomer: (payload: CustomerCreate) =>
    apiRequest<Customer>('/api/v1/customers', { method: 'POST', body: payload }),
  updateCustomer: (id: string, payload: CustomerUpdate) =>
    apiRequest<Customer>(`/api/v1/customers/${encodeURIComponent(id)}`, { method: 'PATCH', body: payload }),
  deleteCustomer: (id: string) =>
    apiRequest<void>(`/api/v1/customers/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  tasks: (signal?: AbortSignal) => apiRequest<CollectionResponse<Task>>('/api/v1/tasks', { signal }),
  createTask: (payload: TaskCreate) =>
    apiRequest<Task>('/api/v1/tasks', { method: 'POST', body: payload }),
  updateTask: (id: string, payload: TaskUpdate) =>
    apiRequest<Task>(`/api/v1/tasks/${encodeURIComponent(id)}`, { method: 'PATCH', body: payload }),
  deleteTask: (id: string) =>
    apiRequest<void>(`/api/v1/tasks/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  defects: (signal?: AbortSignal) =>
    apiRequest<CollectionResponse<Defect>>('/api/v1/defects', { signal }),
  createDefect: (payload: DefectCreate) =>
    apiRequest<Defect>('/api/v1/defects', { method: 'POST', body: payload }),
  updateDefect: (id: string, payload: DefectUpdate) =>
    apiRequest<Defect>(`/api/v1/defects/${encodeURIComponent(id)}`, { method: 'PATCH', body: payload }),
  deleteDefect: (id: string) =>
    apiRequest<void>(`/api/v1/defects/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  me: (signal?: AbortSignal) => apiRequest<MeResponse>('/api/v1/me', { signal }),
  members: (signal?: AbortSignal) =>
    apiRequest<CollectionResponse<TeamMember>>('/api/v1/members', { signal }),
  inviteMember: (payload: TeamMemberInviteRequest) =>
    apiRequest<TeamMember>('/api/v1/members', { method: 'POST', body: payload }),
  updateMember: (memberId: string, payload: TeamMemberUpdateRequest) =>
    apiRequest<TeamMember>(`/api/v1/members/${encodeURIComponent(memberId)}`, {
      method: 'PATCH',
      body: payload,
    }),
  deleteMember: (memberId: string) =>
    apiRequest<void>(`/api/v1/members/${encodeURIComponent(memberId)}`, {
      method: 'DELETE',
    }),
  workspace: (signal?: AbortSignal) => apiRequest<Workspace>('/api/v1/workspace', { signal }),

  channels: (signal?: AbortSignal) =>
    apiRequest<CollectionResponse<Channel>>('/api/v1/channels', { signal }),
  createChannel: (payload: ChannelCreate) =>
    apiRequest<Channel>('/api/v1/channels', { method: 'POST', body: payload }),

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
  createCalendarEvent: (payload: CalendarEventCreate) =>
    apiRequest<CalendarEvent>('/api/v1/calendar/events', { method: 'POST', body: payload }),
  deleteCalendarEvent: (eventId: string) =>
    apiRequest<void>(`/api/v1/calendar/events/${encodeURIComponent(eventId)}`, { method: 'DELETE' }),

  integrations: (signal?: AbortSignal) =>
    apiRequest<CollectionResponse<Integration>>('/api/v1/integrations', { signal }),
};

/**
 * Fetches latest APK release metadata from GET /api/v1/app-release/latest first,
 * falling back to website /version.json if the API has no release published yet.
 */
export async function fetchVersionManifest(signal?: AbortSignal): Promise<VersionManifest | null> {
  if (API_BASE_URL) {
    try {
      const apiRes = await fetch(`${API_BASE_URL}/api/v1/app-release/latest`, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal,
      });
      if (apiRes.ok) {
        const data = (await apiRes.json()) as {
          versionName?: string;
          versionCode?: number;
          minSupportedVersionCode?: number;
          apkUrl?: string;
          sha256?: string;
          fileSizeMb?: number;
          releaseDate?: string;
          releaseNotes?: string[];
        };
        if (typeof data.versionCode === 'number' && typeof data.versionName === 'string') {
          return {
            latestVersionName: data.versionName,
            latestVersionCode: data.versionCode,
            minSupportedVersionCode: data.minSupportedVersionCode ?? 1,
            apkUrl: data.apkUrl ?? '',
            sha256: data.sha256 ?? '',
            fileSizeMb: data.fileSizeMb ?? 0,
            releaseDate: data.releaseDate ?? '',
            releasedAt: data.releaseDate ?? '',
            environment: 'production',
            releaseNotes: Array.isArray(data.releaseNotes) ? data.releaseNotes : [],
          };
        }
      }
    } catch {
      // Fall back to static /version.json
    }
  }

  if (!VERSION_CHECK_URL) return null;
  try {
    const response = await fetch(`${VERSION_CHECK_URL}?t=${Date.now()}`, {
      method: 'GET',
      headers: { Accept: 'application/json', 'Cache-Control': 'no-cache' },
      signal,
    });
    if (!response.ok) return null;
    const payload = (await response.json()) as Partial<VersionManifest> & {
      version?: string;
      versionCode?: number;
    };
    const versionName = payload.latestVersionName ?? payload.version;
    const versionCode = payload.latestVersionCode ?? payload.versionCode;
    if (typeof versionCode !== 'number' || typeof versionName !== 'string') {
      return null;
    }
    return {
      latestVersionName: versionName,
      latestVersionCode: versionCode,
      minSupportedVersionCode:
        typeof payload.minSupportedVersionCode === 'number' ? payload.minSupportedVersionCode : 1,
      apkUrl: typeof payload.apkUrl === 'string' ? payload.apkUrl : '',
      sha256: typeof payload.sha256 === 'string' ? payload.sha256 : '',
      fileSizeMb: typeof payload.fileSizeMb === 'number' ? payload.fileSizeMb : 0,
      releaseDate: typeof payload.releaseDate === 'string' ? payload.releaseDate : '',
      releasedAt: typeof payload.releasedAt === 'string' ? payload.releasedAt : payload.releaseDate ?? '',
      environment: typeof payload.environment === 'string' ? payload.environment : undefined,
      gitCommit: typeof payload.gitCommit === 'string' ? payload.gitCommit : undefined,
      releaseNotes: Array.isArray(payload.releaseNotes) ? payload.releaseNotes : [],
    };
  } catch {
    return null;
  }
}
