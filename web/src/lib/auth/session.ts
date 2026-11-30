import 'server-only';
import { cookies } from 'next/headers';
import { SESSION_COOKIE } from './constants';

// The session is the API's JWT, stored in an httpOnly cookie. The API signs
// and verifies it; the web app only stores and forwards it.

// Matches the API's token lifetime (7 days).
const MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

export async function getSessionToken(): Promise<string | undefined> {
  return (await cookies()).get(SESSION_COOKIE)?.value;
}

export async function setSessionToken(token: string): Promise<void> {
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: MAX_AGE_SECONDS,
  });
}

export async function clearSessionToken(): Promise<void> {
  (await cookies()).delete(SESSION_COOKIE);
}
