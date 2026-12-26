import { useAuthStore } from '@/store/authStore';

function resolveApiBase(): string {
  const raw = (import.meta.env.VITE_API_URL || '').trim();
  if (!raw) return '/api/v1';
  const cleaned = raw.replace(/\/+$/, '');
  if (/^https?:\/\//i.test(cleaned) && !cleaned.endsWith('/api/v1')) {
    return `${cleaned}/api/v1`;
  }
  return cleaned;
}

const API_BASE = resolveApiBase();

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const { accessToken, refreshToken, setTokens, logout } =
    useAuthStore.getState();

  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  if (accessToken) {
    headers.set('Authorization', `Bearer ${accessToken}`);
  }

  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  } catch {
    throw new ApiError(
      'Cannot reach the Creator Desk API server. If hosted on Render Free tier, wait 30 seconds for it to wake up and try again.',
      0,
    );
  }

  if (res.status === 401 && refreshToken && !path.startsWith('/auth/')) {
    const refreshRes = await fetch(`${API_BASE}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });
    if (refreshRes.ok) {
      const data = await refreshRes.json();
      setTokens(data.accessToken, data.refreshToken);
      headers.set('Authorization', `Bearer ${data.accessToken}`);
      res = await fetch(`${API_BASE}${path}`, { ...options, headers });
    } else {
      logout();
    }
  }

  if (!res.ok) {
    let msg = `Request failed (${res.status})`;
    try {
      const errBody = await res.json();
      msg = Array.isArray(errBody.message)
        ? errBody.message.join(', ')
        : errBody.message || msg;
    } catch {
      // ignore json parse error
    }
    throw new ApiError(msg, res.status);
  }

  if (res.status === 204) return undefined as T;
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new ApiError(
      'API URL is not configured properly (received HTML instead of JSON). Make sure VITE_API_URL is set to your Render API URL in Vercel and redeploy.',
      res.status,
    );
  }
  return res.json() as Promise<T>;
}
