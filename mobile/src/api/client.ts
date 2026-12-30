import { API_BASE_URL } from '@/config/env';
import type { ApiErrorEnvelope } from '@/types/api';

export class ApiError extends Error {
  status: number;
  code: string;
  requestId?: string;

  constructor(message: string, status: number, code = 'api_error', requestId?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.requestId = requestId;
  }
}

let accessTokenGetter: () => string | null = () => null;
let refreshTokenHandler: (() => Promise<boolean>) | null = null;
let unauthorizedHandler: (() => void) | null = null;
let refreshInFlight: Promise<boolean> | null = null;

export function configureApiAuth(options: {
  getAccessToken: () => string | null;
  onRefreshToken?: () => Promise<boolean>;
  onUnauthorized: () => void;
}): void {
  accessTokenGetter = options.getAccessToken;
  refreshTokenHandler = options.onRefreshToken ?? null;
  unauthorizedHandler = options.onUnauthorized;
}

function buildUrl(path: string): string {
  if (!API_BASE_URL) {
    throw new ApiError('Production API URL is not configured.', 0, 'missing_api_url');
  }
  return `${API_BASE_URL}/${path.replace(/^\/+/, '')}`;
}

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  signal?: AbortSignal;
  timeoutMs?: number;
  retryOn401?: boolean;
}

async function trySingleFlightRefresh(): Promise<boolean> {
  if (!refreshTokenHandler) return false;
  if (!refreshInFlight) {
    refreshInFlight = refreshTokenHandler().finally(() => {
      refreshInFlight = null;
    });
  }
  return refreshInFlight;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const {
    method = 'GET',
    body,
    signal,
    timeoutMs = 12000,
    retryOn401 = true,
  } = options;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  const onExternalAbort = () => controller.abort();
  if (signal) {
    if (signal.aborted) {
      clearTimeout(timeout);
      throw new ApiError('Request cancelled', 0, 'aborted');
    }
    signal.addEventListener('abort', onExternalAbort, { once: true });
  }

  try {
    const token = accessTokenGetter();
    const headers: Record<string, string> = {
      Accept: 'application/json',
    };

    if (body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(buildUrl(path), {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    const requestId = response.headers.get('X-Request-ID') ?? undefined;

    if (
      response.status === 401 &&
      retryOn401 &&
      !path.startsWith('/api/v1/auth/')
    ) {
      const refreshed = await trySingleFlightRefresh();
      if (refreshed) {
        return apiRequest<T>(path, { ...options, retryOn401: false });
      }
      if (unauthorizedHandler) {
        unauthorizedHandler();
      }
    }

    if (!response.ok) {
      let message = `${path} returned ${response.status}`;
      let code = `http_${response.status}`;
      try {
        const errorBody = (await response.json()) as ApiErrorEnvelope;
        if (errorBody?.error?.message) {
          message = errorBody.error.message;
        } else if (errorBody?.detail) {
          message = errorBody.detail;
        }
        if (errorBody?.error?.code) {
          code = errorBody.error.code;
        }
      } catch {
        // Keep status fallback when response isn't JSON
      }

      if (response.status === 401 && !retryOn401 && unauthorizedHandler) {
        unauthorizedHandler();
      }

      throw new ApiError(message, response.status, code, requestId);
    }

    if (response.status === 204) {
      return undefined as T;
    }

    return (await response.json()) as T;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    if (error instanceof Error && error.name === 'AbortError') {
      throw new ApiError('Request timed out. Check your connection.', 0, 'timeout');
    }
    throw new ApiError(
      error instanceof Error ? error.message : 'Unable to reach the API.',
      0,
      'network_error',
    );
  } finally {
    clearTimeout(timeout);
    if (signal) {
      signal.removeEventListener('abort', onExternalAbort);
    }
  }
}
