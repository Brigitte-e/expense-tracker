'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useForecastControllerSetOneOff } from '@/lib/api/generated/endpoints/forecast/forecast';
import type { ForecastRunDto, OneOffPurchaseDto } from '@/lib/api/generated/model';
import { formatMoney } from '@/lib/forecast/format';
import { invalidateForecastData } from '@/lib/forecast/invalidate';
import { formatDate } from '@/lib/transactions/format';
import { Section } from './shared';

const BUTTON =
  'shrink-0 rounded-md border border-zinc-300 px-2 py-1 text-sm font-medium hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:hover:bg-zinc-900';

/**
 * Large purchases and whether forecasts learn from them. One-offs stay in
 * history and statistics; they are only left out of the spending models.
 */
export function OneOffsSection({ run, currency }: { run: ForecastRunDto; currency: string }) {
  const queryClient = useQueryClient();
  const setOneOff = useForecastControllerSetOneOff({
    mutation: { onSuccess: () => invalidateForecastData(queryClient) },
  });
  if (run.oneOffs.length === 0 && run.largePurchases.length === 0) return null;

  const pending = setOneOff.isPending ? setOneOff.variables?.transactionId : undefined;
  const row = (purchase: OneOffPurchaseDto, oneOff: boolean) => (
    <li key={purchase.transactionId} className="flex items-center justify-between gap-4 py-2">
      <div className="min-w-0">
        <p className="truncate font-medium">{purchase.description}</p>
        <p className="text-zinc-500">
          {formatDate(purchase.day)} · {purchase.category}
          {oneOff && (purchase.source === 'AUTO' ? ' · detected automatically' : ' · marked by you')}
        </p>
      </div>
      <div className="flex items-center gap-3">
        <span className="tabular-nums">{formatMoney(purchase.amount, currency)}</span>
        <button
          type="button"
          className={BUTTON}
          disabled={pending !== undefined}
          aria-label={`${oneOff ? 'Include' : 'Leave out'} ${purchase.description} ${oneOff ? 'in' : 'of'} forecasts`}
          onClick={() => setOneOff.mutate({ transactionId: purchase.transactionId, data: { oneOff: !oneOff } })}
        >
          {pending === purchase.transactionId ? 'Saving…' : oneOff ? 'Include' : 'Treat as one-off'}
        </button>
      </div>
    </li>
  );

  return (
    <Section title="One-off purchases">
      <p className="text-sm text-zinc-500">
        Purchases that won’t repeat (a car, furniture, a deposit) are left out of the spending forecast so they are not
        spread over future months. They stay in your history and statistics.
      </p>
      {setOneOff.error && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          The change could not be saved. Try again.
        </p>
      )}
      {run.oneOffs.length > 0 && (
        <div className="text-sm">
          <h3 className="font-medium">Left out of the forecast</h3>
          <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">{run.oneOffs.map((p) => row(p, true))}</ul>
        </div>
      )}
      {run.largePurchases.length > 0 && (
        <div className="text-sm">
          <h3 className="font-medium">Largest purchases the forecast learns from</h3>
          <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
            {run.largePurchases.map((p) => row(p, false))}
          </ul>
        </div>
      )}
    </Section>
  );
}
