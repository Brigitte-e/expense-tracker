'use client';

import { revalidateLogic, useForm } from '@tanstack/react-form';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { z } from 'zod';
import { TextField } from '@/components/text-field';
import {
  useRecurringControllerList,
  useRecurringControllerRemove,
  useRecurringControllerUpdate,
} from '@/lib/api/generated/endpoints/recurring/recurring';
import type { RecurringPatternDto } from '@/lib/api/generated/model';
import { formatMoney, formatSignedRate } from '@/lib/forecast/format';
import { invalidateForecastData } from '@/lib/forecast/invalidate';
import { LoadError } from '../dashboard/load-error';
import { Section } from './shared';

const FREQUENCY: Record<string, string> = {
  WEEKLY: 'Weekly',
  BIWEEKLY: 'Every 2 weeks',
  MONTHLY: 'Monthly',
  QUARTERLY: 'Quarterly',
  SEMIANNUAL: 'Twice a year',
  ANNUAL: 'Yearly',
};

const STATUS: Record<string, string> = {
  DETECTED: 'Detected',
  CONFIRMED: 'Confirmed',
  REJECTED: 'Rejected',
  CANCELLED: 'Cancelled',
  MANUAL: 'Added by you',
};

export function RecurringTab({ currency }: { currency: string }) {
  const { data, error, refetch, isFetching } = useRecurringControllerList({ currency });
  const [showAll, setShowAll] = useState(false);

  if (!data) {
    if (error && error.status !== 401) {
      return <LoadError what="recurring payments" error={error} retrying={isFetching} onRetry={() => void refetch()} />;
    }
    return <p className="text-zinc-500">Finding recurring payments…</p>;
  }
  if (data.length === 0) {
    return <p className="text-zinc-500">No recurring {currency} payments found yet.</p>;
  }

  // Weak, unconfirmed detections are hidden by default.
  const visible = showAll ? data : data.filter((row) => row.modeled || row.status !== 'DETECTED' || row.detectionScore >= 0.6);

  return (
    <Section
      title={`Recurring payments (${currency})`}
      actions={
        <label className="flex items-center gap-2 text-sm text-zinc-600 dark:text-zinc-400">
          <input type="checkbox" checked={showAll} onChange={(event) => setShowAll(event.target.checked)} />
          Show weak detections ({data.length - visible.length} hidden)
        </label>
      }
    >
      <p className="text-sm text-zinc-500">
        Payments marked “Forecast separately” use their own schedule and amount and are not counted again in category
        spending. Fixed amounts are not raised with inflation unless you schedule a change. The detection score ranks how
        regular a payment looks; it is not a probability.
      </p>
      <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
        {visible.map((pattern) => (
          <PatternRow key={pattern.key} pattern={pattern} currency={currency} />
        ))}
      </ul>
    </Section>
  );
}

function PatternRow({ pattern, currency }: { pattern: RecurringPatternDto; currency: string }) {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);
  const onSuccess = () => invalidateForecastData(queryClient);
  const update = useRecurringControllerUpdate({ mutation: { onSuccess } });
  const remove = useRecurringControllerRemove({ mutation: { onSuccess } });
  const busy = update.isPending || remove.isPending;
  const error = update.error ?? remove.error;
  const setStatus = (status: 'CONFIRMED' | 'REJECTED' | 'CANCELLED') =>
    update.mutate({ key: pattern.key, data: { status } });

  return (
    <li className="flex flex-col gap-2 py-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <p className="font-medium">
            {pattern.label}{' '}
            <span className="text-sm font-normal text-zinc-500">
              · {pattern.category} · {STATUS[pattern.status] ?? pattern.status}
              {pattern.salaryLike && ' · salary'}
            </span>
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            {FREQUENCY[pattern.frequency] ?? pattern.frequency} · {pattern.amountType === 'FIXED' ? 'fixed' : 'variable'}{' '}
            {formatMoney(pattern.expectedAmount, currency)}
            {pattern.direction === 'INFLOW' ? ' in' : ' out'}
            {pattern.nextDate && pattern.active && !pattern.endDate && ` · next ${pattern.nextDate}`}
            {pattern.endDate && ` · ends ${pattern.endDate}`}
            {!pattern.active && pattern.status === 'DETECTED' && ' · seems to have stopped'}
            {` · ${pattern.occurrences} payments seen · score ${pattern.detectionScore.toFixed(2)}`}
          </p>
          {pattern.priceChanges.length > 0 && (
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              Price changes:{' '}
              {pattern.priceChanges
                .map((change) => `${change.date}: ${formatMoney(change.previousAmount, currency)} → ${formatMoney(change.newAmount, currency)} (${formatSignedRate(change.change)})`)
                .join('; ')}
            </p>
          )}
          <p className="text-xs text-zinc-500">{pattern.modeled ? 'Forecast separately' : 'Part of category spending'}</p>
        </div>
        <div className="flex flex-wrap gap-2 text-sm">
          {pattern.status !== 'CONFIRMED' && pattern.status !== 'MANUAL' && (
            <Action onClick={() => setStatus('CONFIRMED')} disabled={busy}>Confirm</Action>
          )}
          {pattern.status !== 'REJECTED' && pattern.status !== 'MANUAL' && (
            <Action onClick={() => setStatus('REJECTED')} disabled={busy}>Not recurring</Action>
          )}
          {pattern.status !== 'CANCELLED' && <Action onClick={() => setStatus('CANCELLED')} disabled={busy}>Cancelled</Action>}
          <Action onClick={() => setEditing((value) => !value)} disabled={busy}>Edit amount</Action>
          {pattern.status !== 'DETECTED' && (
            <Action onClick={() => remove.mutate({ key: pattern.key })} disabled={busy}>
              {pattern.source === 'MANUAL' ? 'Delete' : 'Reset'}
            </Action>
          )}
        </div>
      </div>
      {editing && (
        <AmountForm
          pattern={pattern}
          currency={currency}
          disabled={busy}
          onSubmit={(amount, effectiveMonth) => {
            update.mutate(
              {
                key: pattern.key,
                data: effectiveMonth
                  ? { scheduledChanges: [...pattern.scheduledChanges.map((c) => ({ effectiveMonth: c.effectiveMonth, amount: String(c.amount) })), { effectiveMonth, amount }] }
                  : { amount, status: pattern.status === 'MANUAL' ? undefined : 'CONFIRMED' },
              },
              { onSuccess: () => setEditing(false) },
            );
          }}
        />
      )}
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error.message}
        </p>
      )}
    </li>
  );
}

function Action({ children, ...props }: React.ComponentProps<'button'>) {
  return (
    <button
      type="button"
      {...props}
      className="rounded-md border border-zinc-300 px-2.5 py-1 hover:bg-zinc-50 disabled:opacity-60 dark:border-zinc-700 dark:hover:bg-zinc-900"
    >
      {children}
    </button>
  );
}

const amountSchema = z.object({
  amount: z.string().trim().regex(/^\d+(\.\d{1,2})?$/, 'Enter an amount such as 33 or 33.50'),
  effectiveMonth: z.string().regex(/^(\d{4}-\d{2})?$/, 'Use YYYY-MM, or leave empty'),
});

function AmountForm({
  pattern,
  currency,
  disabled,
  onSubmit,
}: {
  pattern: RecurringPatternDto;
  currency: string;
  disabled: boolean;
  onSubmit: (amount: string, effectiveMonth: string | undefined) => void;
}) {
  const form = useForm({
    defaultValues: { amount: String(pattern.expectedAmount), effectiveMonth: '' },
    validationLogic: revalidateLogic(),
    validators: { onDynamic: amountSchema },
    onSubmit: ({ value }) => {
      const parsed = amountSchema.parse(value);
      onSubmit(parsed.amount, parsed.effectiveMonth || undefined);
    },
  });
  return (
    <form
      noValidate
      aria-label={`Change the amount of ${pattern.label}`}
      className="flex flex-wrap items-end gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <fieldset disabled={disabled} className="flex flex-wrap items-start gap-3">
        <form.Field name="amount">
          {(field) => <TextField field={field} label={`Amount (${currency})`} inputMode="decimal" autoComplete="off" />}
        </form.Field>
        <form.Field name="effectiveMonth">
          {(field) => (
            <TextField field={field} label="From month" type="month" hint="Empty: change it now. A month: schedule a price change." />
          )}
        </form.Field>
      </fieldset>
      <button type="submit" disabled={disabled} className="rounded-md bg-foreground px-3 py-2 text-sm font-medium text-background disabled:opacity-60">
        Save
      </button>
    </form>
  );
}
