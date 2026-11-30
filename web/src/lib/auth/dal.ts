import 'server-only';
import { cacheLife } from 'next/cache';
import { redirect } from 'next/navigation';
import { authControllerMe } from '@/lib/api/generated/endpoints/auth/auth';
import type { PublicUserDto } from '@/lib/api/generated/model';

// Data Access Layer: the one place that resolves the signed-in user.
// `use cache: private` lets it read the session cookie inside a cached scope,
// so repeated calls in one request share a single /auth/me round trip.
// Callers must sit behind a <Suspense> boundary (it reads the request).

export async function getCurrentUser(): Promise<PublicUserDto> {
  'use cache: private';
  cacheLife({ stale: 60 });

  const res = await authControllerMe();
  if (res.status === 401) {
    // No cookie, or the API rejected the token (expired or invalid).
    redirect('/auth/login');
  }
  // Runtime statuses aren't limited to the documented ones (e.g. a 500).
  if (res.status !== 200) {
    throw new Error('Could not load the current user');
  }

  return res.data;
}
