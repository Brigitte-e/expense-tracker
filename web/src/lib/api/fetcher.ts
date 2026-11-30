import 'server-only';
import { getSessionToken } from '@/lib/auth/session';

// Custom fetch used by every Orval-generated endpoint function.
//
// All API calls run on the Next.js server (Server Components, Server Actions),
// so the JWT never reaches the browser and the API needs no CORS setup.
// The generated functions return `{ data, status, headers }`, typed as a union
// over the documented status codes, so callers can branch on `status`.

const API_URL = process.env.API_URL ?? 'http://localhost:3001';

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const headers = new Headers(options.headers);
  if (!headers.has('Authorization')) {
    const token = await getSessionToken();
    if (token) headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(new URL(path, API_URL), {
    ...options,
    headers,
  });

  const body = [204, 205, 304].includes(response.status)
    ? null
    : await response.text();
  const data = body ? safeJson(body) : undefined;

  return { data, status: response.status, headers: response.headers } as T;
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}
