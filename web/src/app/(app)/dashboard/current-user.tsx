'use client';

import { useAuthControllerMe } from '@/lib/api/generated/endpoints/auth/auth';

export function CurrentUser() {
  const { data: user, error, refetch } = useAuthControllerMe();

  if (user) {
    return (
      <p>
        Signed in as <span className="font-medium">{user.email}</span>
      </p>
    );
  }

  // A 401 is redirecting to sign-in (see providers.tsx).
  if (error && error.status !== 401) {
    return (
      <div role="alert" className="flex items-center gap-3">
        <p>Could not load your account.</p>
        <button
          type="button"
          onClick={() => void refetch()}
          className="underline"
        >
          Try again
        </button>
      </div>
    );
  }

  return <p className="text-zinc-500">Loading your account…</p>;
}
