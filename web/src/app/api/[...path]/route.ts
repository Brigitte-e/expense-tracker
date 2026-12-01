import type { NextRequest } from 'next/server';
import { AuthControllerLoginResponse } from '@/lib/api/generated/zod/auth/auth.zod';
import {
  clearSessionToken,
  getSessionToken,
  setSessionToken,
} from '@/lib/auth/session';

// Forwards browser requests to the Expense Tracker API, adding the JWT from
// the httpOnly session cookie so the token is never exposed to the browser.

const API_URL = process.env.API_URL ?? 'http://localhost:3001';

type Context = RouteContext<'/api/[...path]'>;

async function handler(request: NextRequest, { params }: Context) {
  const { path } = await params;
  if (path.some((segment) => segment === '.' || segment === '..')) {
    return error(400, 'Invalid path');
  }
  if (request.method !== 'GET' && !isSameOrigin(request)) {
    return error(403, 'Cross-origin request rejected');
  }

  const route = `${request.method} /${path.join('/')}`;

  // Handled here: the API has no logout, the session is only a cookie.
  if (route === 'POST /auth/logout') {
    await clearSessionToken();
    return new Response(null, { status: 204 });
  }

  const isSignIn =
    route === 'POST /auth/login' || route === 'POST /auth/register';
  const token = isSignIn ? undefined : await getSessionToken();

  const headers = new Headers();
  const contentType = request.headers.get('content-type');
  if (contentType) headers.set('content-type', contentType);
  if (token) headers.set('authorization', `Bearer ${token}`);

  const url = new URL(`/${path.map(encodeURIComponent).join('/')}`, API_URL);
  url.search = request.nextUrl.search;

  let status: number;
  let body: ArrayBuffer;
  let responseType: string | null;
  try {
    const response = await fetch(url, {
      method: request.method,
      headers,
      body: request.method === 'GET' ? undefined : await request.arrayBuffer(),
      cache: 'no-store',
      signal: request.signal,
    });
    status = response.status;
    responseType = response.headers.get('content-type');
    body = await response.arrayBuffer();
  } catch {
    return error(502, 'Could not reach the server. Please try again.');
  }

  if (isSignIn && status >= 200 && status < 300) {
    const result = AuthControllerLoginResponse.safeParse(parseJson(body));
    if (!result.success) return error(502, 'Unexpected response from the API');

    await setSessionToken(result.data.access_token);
    // Same shape as the API's response, without the token.
    return Response.json({ access_token: '' }, { status });
  }

  // The API rejected the stored token (expired or invalid): drop it.
  if (token && status === 401) await clearSessionToken();

  return new Response([204, 205, 304].includes(status) ? null : body, {
    status,
    headers: {
      'cache-control': 'no-store',
      ...(responseType && { 'content-type': responseType }),
    },
  });
}

// CSRF protection: browsers always send Origin on non-GET requests.
function isSameOrigin(request: NextRequest): boolean {
  const origin = request.headers.get('origin');
  return (
    !!origin &&
    URL.canParse(origin) &&
    new URL(origin).host === request.headers.get('host')
  );
}

function parseJson(body: ArrayBuffer): unknown {
  try {
    return JSON.parse(new TextDecoder().decode(body));
  } catch {
    return undefined;
  }
}

function error(status: number, message: string) {
  return Response.json({ statusCode: status, message }, { status });
}

export {
  handler as DELETE,
  handler as GET,
  handler as PATCH,
  handler as POST,
  handler as PUT,
};
