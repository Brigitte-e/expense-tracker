import type { Metadata } from 'next';
import { Suspense } from 'react';
import { CurrentUser } from './current-user';
import { LogoutButton } from './logout-button';

export const metadata: Metadata = { title: 'Dashboard' };

export default function DashboardPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 px-4 py-12">
      <header className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Expense Tracker</h1>
        <LogoutButton />
      </header>
      <Suspense
        fallback={<p className="text-zinc-500">Loading your account…</p>}
      >
        <CurrentUser />
      </Suspense>
    </main>
  );
}
