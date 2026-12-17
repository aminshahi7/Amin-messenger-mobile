import * as SecureStore from 'expo-secure-store';

import { API_BASE_URL, WEB_ORIGIN } from '@/constants/api';

const TOKEN_KEY = 'amin-messenger-jwt';
const unauthorizedListeners = new Set<() => void>();

export function subscribeToUnauthorized(listener: () => void) {
  unauthorizedListeners.add(listener);
  return () => {
    unauthorizedListeners.delete(listener);
  };
}

function extractToken(response: Response) {
  const setCookie = response.headers.get('set-cookie');
  const match = setCookie?.match(/(?:^|;\s*)token=([^;]+)/);
  return match?.[1] ?? null;
}

export async function saveTokenFromResponse(response: Response) {
  const token = extractToken(response);
  if (!token) {
    throw new Error('The server did not provide an authentication token.');
  }
  await SecureStore.setItemAsync(TOKEN_KEY, token);
}

export async function getStoredToken() {
  return SecureStore.getItemAsync(TOKEN_KEY);
}

export async function clearStoredToken() {
  await SecureStore.deleteItemAsync(TOKEN_KEY);
}

export async function apiFetch(path: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers);
  const token = await getStoredToken();

  if (token) {
    headers.set('Cookie', `token=${token}`);
  }
  headers.set('Origin', WEB_ORIGIN);
  if (typeof init.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers,
    credentials: 'include',
  });

  const refreshedToken = extractToken(response);
  if (refreshedToken) {
    await SecureStore.setItemAsync(TOKEN_KEY, refreshedToken);
  }
  if (response.status === 401) {
    await clearStoredToken();
    unauthorizedListeners.forEach((listener) => listener());
  }

  return response;
}

export async function responseError(response: Response, fallback: string) {
  const text = await response.text().catch(() => '');
  if (text.trim()) {
    try {
      const body: unknown = JSON.parse(text);
      if (body && typeof body === 'object') {
        const details = body as { message?: unknown; detail?: unknown };
        if (typeof details.message === 'string') return details.message;
        if (typeof details.detail === 'string') return details.detail;
      }
    } catch {
      return text;
    }
  }
  return `${fallback} (HTTP ${response.status}).`;
}

export function createMultipartForm(
  objectPartName: string,
  objectPart: Record<string, string>,
  image?: { uri: string; name: string; type: string } | null,
) {
  const form = new FormData();
  form.append(
    objectPartName,
    new Blob([JSON.stringify(objectPart)], { type: 'application/json' }),
  );
  if (image) {
    appendNativeImage(form, image);
  }
  return form;
}

export function appendNativeImage(
  form: FormData,
  image: { uri: string; name: string; type: string },
) {
  form.append('profilePicture', image as unknown as Blob);
}
