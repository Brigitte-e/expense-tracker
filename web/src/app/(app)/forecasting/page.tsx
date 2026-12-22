import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Forecasting } from './forecasting';

export const metadata: Metadata = { title: 'Forecasting' };

export default function ForecastingPage() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-4 py-12">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">Forecasting</h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Statistical projections from your own history and official inflation data. They are estimates, not
          guarantees.
        </p>
      </header>
      <Suspense fallback={<p className="text-zinc-500">Loading…</p>}>
        <Forecasting />
      </Suspense>
    </div>
  );
}
