import type { Metadata } from 'next';
import { Suspense } from 'react';
import { logout } from '@/lib/auth/actions';
import { getCurrentUser } from '@/lib/auth/dal';

export const metadata: Metadata = { title: 'Dashboard' };

export default function DashboardPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 px-4 py-12">
      <header className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Expense Tracker</h1>
        <form action={logout}>
          <button
            type="submit"
            className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
          >
            Sign out
          </button>
        </form>
      </header>
      <Suspense
        fallback={<p className="text-zinc-500">Loading your account…</p>}
      >
        <Welcome />
      </Suspense>
    </main>
  );
}

async function Welcome() {
  const user = await getCurrentUser();
  return (
    <p>
      Signed in as <span className="font-medium">{user.email}</span>
    </p>
  );
}
