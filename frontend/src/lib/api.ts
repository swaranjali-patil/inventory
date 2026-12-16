const API_BASE = (
  import.meta.env.VITE_API_URL || (import.meta.env.DEV ? '/api' : '')
).replace(/\/+$/, '');

export const isDemoOnlyMode = !API_BASE;

export function getToken(): string | null {
  return localStorage.getItem('wf_token');
}

export function setToken(token: string | null): void {
  if (token) {
    localStorage.setItem('wf_token', token);
  } else {
    localStorage.removeItem('wf_token');
  }
}

export async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  if (!API_BASE) {
    throw new Error('Backend URL is not configured. Set VITE_API_URL in the frontend deployment.');
  }

  const token = getToken();
  const isFormData = options.body instanceof FormData;

  const headers: Record<string, string> = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    const errData = await res.json().catch(() => ({ message: res.statusText }));
    throw new Error(errData.message || `Request failed (${res.status})`);
  }

  return res.json() as Promise<T>;
}

export function getAssetUrl(path: string): string {
  if (!path) return '';
  if (path.startsWith('http')) return path;
  const base = (import.meta.env.VITE_API_URL || '').replace(/\/api$/, '');
  return `${base}${path}`;
}
