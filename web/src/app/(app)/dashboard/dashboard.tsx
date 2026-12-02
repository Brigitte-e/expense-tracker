'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useId } from 'react';
import { useStatisticsControllerCurrencies } from '@/lib/api/generated/endpoints/statistics/statistics';
import type { CurrencyStatisticDto } from '@/lib/api/generated/model';
import { formatCount } from '@/lib/transactions/format';
import { CategoryBreakdown } from './category-breakdown';
import { CategoryTrend } from './category-trend';
import { LoadError } from './load-error';
import { MonthlyChart } from './monthly-chart';
import { SummaryTiles } from './summary-tiles';

/**
 * Statistics for one currency at a time, since amounts in different
 * currencies don't add up. The choice lives in the URL (?currency=EUR);
 * without one, it's the currency with the most transactions.
 */
export function Dashboard() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    data: currencies,
    error,
    refetch,
    isFetching,
  } = useStatisticsControllerCurrencies();

  if (!currencies) {
    // A 401 is redirecting to sign-in (see providers.tsx).
    if (error && error.status !== 401) {
      return (
        <LoadError
          what="your statistics"
          error={error}
          retrying={isFetching}
          onRetry={() => void refetch()}
        />
      );
    }
    return <p className="text-zinc-500">Loading statistics…</p>;
  }

  if (currencies.length === 0) {
    return (
      <p className="text-zinc-500">
        No transactions yet.{' '}
        <Link href="/transactions" className="text-foreground underline">
          Add or import some
        </Link>{' '}
        to see your statistics.
      </p>
    );
  }

  const requested = searchParams.get('currency');
  // The API lists the most used currency first.
  const currency =
    currencies.find((row) => row.currency === requested)?.currency ??
    currencies[0].currency;

  return (
    <>
      {currencies.length > 1 && (
        <CurrencySelect
          currencies={currencies}
          value={currency}
          onChange={(next) =>
            router.replace(
              `/dashboard?${new URLSearchParams({ currency: next })}`,
              {
                scroll: false,
              },
            )
          }
        />
      )}
      <SummaryTiles currency={currency} />
      <MonthlyChart currency={currency} />
      <CategoryBreakdown currency={currency} />
      <CategoryTrend currency={currency} />
    </>
  );
}

type CurrencySelectProps = {
  currencies: CurrencyStatisticDto[];
  value: string;
  onChange: (currency: string) => void;
};

function CurrencySelect({ currencies, value, onChange }: CurrencySelectProps) {
  const id = useId();

  return (
    <div className="flex flex-wrap items-center gap-3">
      <label htmlFor={id} className="text-sm font-medium">
        Currency
      </label>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-[38px] rounded-md border border-zinc-300 bg-background px-3 text-sm outline-none focus:border-foreground dark:border-zinc-700"
      >
        {currencies.map(({ currency, count }) => (
          <option key={currency} value={currency}>
            {currency} · {formatCount(count, 'transaction')}
          </option>
        ))}
      </select>
    </div>
  );
}
