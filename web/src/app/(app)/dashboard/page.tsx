import type { Metadata } from 'next';
import { Suspense } from 'react';
import { CurrentUser } from './current-user';
import { Dashboard } from './dashboard';
import { LogoutButton } from './logout-button';

export const metadata: Metadata = { title: 'Dashboard' };

export default function DashboardPage() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-4 py-12">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold">Dashboard</h1>
          <Suspense
            fallback={<p className="text-zinc-500">Loading your account…</p>}
          >
            <div className="text-sm text-zinc-600 dark:text-zinc-400">
              <CurrentUser />
            </div>
          </Suspense>
        </div>
        <LogoutButton />
      </header>
      <Suspense fallback={<p className="text-zinc-500">Loading…</p>}>
        <Dashboard />
      </Suspense>
    </div>
  );
}
