export interface ApiError {
  status: number;
  message: string;
  code?: string;
}

const RAW_BASE_URL =
  (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim() ||
  (import.meta.env.PROD ? '/api/v1' : '');
const RAW_WS_URL =
  (import.meta.env.VITE_WS_URL as string | undefined)?.trim() ||
  (import.meta.env.PROD ? 'wss://veyra-backend-engine.onrender.com/ws' : '');
const RAW_LOCATION_URL =
  (import.meta.env.VITE_LOCATION_API_URL as string | undefined)?.trim() ||
  (import.meta.env.PROD ? '/api/v1' : '');
const RAW_MAPBOX_TOKEN =
  (import.meta.env.VITE_MAPBOX_ACCESS_TOKEN as string | undefined)?.trim() ||
  'pk.eyJ1IjoidWRheXBhdGVsNDAwMiIsImEiOiJjbXg3dHZqM2cwMjBzMnhzZml5MnMwYTdhIn0.oMutW1ETDuH_1v_yn9HVAA';

export const backendConfig = {
  apiBaseUrl: RAW_BASE_URL.replace(/\/+$/, ''),
  wsUrl: RAW_WS_URL,
  locationApiUrl: RAW_LOCATION_URL,
  mapboxToken: RAW_MAPBOX_TOKEN,
  isLiveBackendConfigured: RAW_BASE_URL.length > 0,
  isRealtimeConfigured: RAW_WS_URL.length > 0,
  isLocationApiConfigured: RAW_LOCATION_URL.length > 0,
  isMapboxConfigured: RAW_MAPBOX_TOKEN.length > 0,
};

let authTokenProvider: () => string | null = () => null;
let onUnauthorizedHandler: () => void = () => {};

export function registerApiAuthHandlers(
  getToken: () => string | null,
  onUnauthorized: () => void
) {
  authTokenProvider = getToken;
  onUnauthorizedHandler = onUnauthorized;
}

export async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  if (!backendConfig.isLiveBackendConfigured) {
    throw {
      status: 503,
      code: 'BACKEND_UNCONFIGURED',
      message: 'Backend service is currently unavailable.',
    } satisfies ApiError;
  }

  const token = authTokenProvider();
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 15000);

  try {
    const response = await fetch(`${backendConfig.apiBaseUrl}${endpoint}`, {
      ...options,
      headers,
      signal: controller.signal,
    });

    if (response.status === 401 && !endpoint.includes('/auth/login')) {
      onUnauthorizedHandler();
      throw {
        status: 401,
        code: 'SESSION_EXPIRED',
        message: 'Your administrative session has expired. Please sign in again.',
      } satisfies ApiError;
    }

    if (!response.ok) {
      let message = `Request failed with status ${response.status}`;
      try {
        const body = (await response.json()) as { message?: string; error?: string };
        message = body.message ?? body.error ?? message;
      } catch {
        // Ignore JSON parse errors on non-JSON error responses
      }
      throw {
        status: response.status,
        message,
      } satisfies ApiError;
    }

    if (response.status === 204) {
      return undefined as T;
    }

    return (await response.json()) as T;
  } catch (err) {
    if ((err as Error)?.name === 'AbortError') {
      throw {
        status: 408,
        code: 'TIMEOUT',
        message: 'Backend request timed out. Verify connectivity to the VEYRA API.',
      } satisfies ApiError;
    }
    throw err;
  } finally {
    window.clearTimeout(timeoutId);
  }
}
