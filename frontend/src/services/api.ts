import { Capacitor } from '@capacitor/core';

export const API_BASE = (
  import.meta.env.VITE_API_BASE_URL ||
  (Capacitor.isNativePlatform()
    ? ''
    : 'http://localhost:5000')
).replace(/\/$/, '');

export async function apiRequest<T = unknown>(
  endpoint: string,
  options: RequestInit = {},
  token?: string
): Promise<T> {
  if (!API_BASE) {
    throw new Error('Mobile API server address is not configured.');
  }

  const headers = new Headers(options.headers);

  if (options.body && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
    cache: 'no-store',
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || `Request failed: ${response.status}`);
  }

  return data as T;
}

export async function fetchProtectedMedia(
  endpoint: string,
  token: string
): Promise<string> {
  if (!API_BASE) {
    throw new Error('API server is not configured.');
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
    cache: 'no-store',
  });

  if (!response.ok) {
    throw new Error(`Media loading failed: ${response.status}`);
  }

  return URL.createObjectURL(await response.blob());
}
