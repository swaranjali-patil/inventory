import { getDemoResponse } from './demoData';

const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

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
  if (isDemoOnlyMode) {
    const method = options.method?.toUpperCase() || 'GET';
    if (method === 'POST' && endpoint.startsWith('/salary/generate')) {
      return Promise.resolve(getDemoResponse(endpoint) as T);
    }
    if (method !== 'GET' && method !== 'HEAD') {
      throw new Error('Sample demo mode is read-only. Changes are not saved.');
    }
    return Promise.resolve(getDemoResponse(endpoint) as T);
  }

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
