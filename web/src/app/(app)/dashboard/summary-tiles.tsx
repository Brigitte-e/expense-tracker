'use client';

import { keepPreviousData } from '@tanstack/react-query';
import { useStatisticsControllerSummary } from '@/lib/api/generated/endpoints/statistics/statistics';
import { formatMoney, formatSignedMoney } from '@/lib/statistics/format';
import { LoadError } from './load-error';

export function SummaryTiles({ currency }: { currency: string }) {
  const { data, error, refetch, isFetching, isPlaceholderData } =
    useStatisticsControllerSummary(
      { currency },
      // Keep the old totals on screen while another currency loads.
      { query: { placeholderData: keepPreviousData } },
    );

  if (!data) {
    // A 401 is redirecting to sign-in (see providers.tsx).
    if (error && error.status !== 401) {
      return (
        <LoadError
          what="your totals"
          error={error}
          retrying={isFetching}
          onRetry={() => void refetch()}
        />
      );
    }
    return <p className="text-zinc-500">Loading totals…</p>;
  }

  // The placeholder is in the previous currency.
  const shown = isPlaceholderData ? undefined : currency;

  return (
    <dl
      aria-busy={isPlaceholderData}
      className={`grid gap-4 transition-opacity sm:grid-cols-3 ${isPlaceholderData ? 'opacity-60' : ''}`}
    >
      <Tile label="Income" value={shown && formatMoney(data.income, shown)} />
      <Tile
        label="Expenses"
        value={shown && formatMoney(data.expenses, shown)}
      />
      <Tile
        label="Balance"
        value={shown && formatSignedMoney(data.balance, shown)}
      />
    </dl>
  );
}

function Tile({ label, value }: { label: string; value: string | undefined }) {
  return (
    <div className="flex flex-col gap-1 rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
      <dt className="text-sm text-zinc-500">{label}</dt>
      <dd className="text-2xl font-semibold tabular-nums">{value ?? '…'}</dd>
    </div>
  );
}
