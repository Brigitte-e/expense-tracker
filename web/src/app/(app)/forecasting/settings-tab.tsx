'use client';

import { revalidateLogic, useForm } from '@tanstack/react-form';
import { useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { TextField } from '@/components/text-field';
import {
  useForecastControllerGetSettings,
  useForecastControllerUpdateSettings,
} from '@/lib/api/generated/endpoints/forecast/forecast';
import type { ForecastSettingsDto } from '@/lib/api/generated/model';
import { formatMoney } from '@/lib/forecast/format';
import { invalidateForecastData } from '@/lib/forecast/invalidate';

const schema = z.object({
  amount: z
    .string()
    .trim()
    .regex(/^-?\d+(\.\d{1,2})?$/, 'Enter an amount such as 2500 or 2500.50')
    .or(z.literal('')),
  asOf: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Pick a date'),
  minimum: z
    .string()
    .trim()
    .regex(/^-?\d+(\.\d{1,2})?$/, 'Enter an amount such as 1000')
    .or(z.literal('')),
  inflationCountry: z
    .string()
    .trim()
    .regex(/^[A-Za-z]{2}$/, 'Two-letter country code, e.g. ES'),
});

/** Starting balance (for the liquidity projection) and inflation country. */
export function SettingsTab({ currency }: { currency: string | undefined }) {
  const { data } = useForecastControllerGetSettings();

  return (
    <section aria-labelledby="forecast-settings-heading" className="flex flex-col gap-1">
      <h2 id="forecast-settings-heading" className="text-lg font-semibold">
        Forecast settings
      </h2>
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        These apply to every forecast in General.{currency && ` Balances are set per currency; showing ${currency}.`}
      </p>
      {data ? (
        <SettingsForm key={currency ?? ''} settings={data} currency={currency} />
      ) : (
        <p className="mt-3 text-zinc-500">Loading…</p>
      )}
    </section>
  );
}

function SettingsForm({ settings, currency }: { settings: ForecastSettingsDto; currency: string | undefined }) {
  const queryClient = useQueryClient();
  const { mutate, isPending, error, isSuccess } = useForecastControllerUpdateSettings({
    mutation: { onSuccess: () => invalidateForecastData(queryClient) },
  });
  const balance = currency ? settings.startingBalances[currency] : undefined;
  const today = new Date().toISOString().slice(0, 10);

  const form = useForm({
    defaultValues: {
      amount: balance?.amount ?? '',
      asOf: balance?.asOf ?? today,
      minimum: balance?.minimum ?? '',
      inflationCountry: settings.inflationCountry,
    },
    validationLogic: revalidateLogic(),
    validators: { onDynamic: schema },
    onSubmit: ({ value }) => {
      const parsed = schema.parse(value);
      mutate({
        data: {
          inflationCountry: parsed.inflationCountry.toUpperCase(),
          ...(currency && {
            startingBalances: {
              [currency]:
                parsed.amount === ''
                  ? null
                  : { amount: parsed.amount, asOf: parsed.asOf, ...(parsed.minimum !== '' && { minimum: parsed.minimum }) },
            },
          }),
        },
      });
    },
  });

  return (
    <form
      noValidate
      aria-label="Forecast settings"
      className="mt-4 flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (!isPending) void form.handleSubmit();
      }}
    >
      <fieldset disabled={isPending} className="grid min-w-0 items-start gap-4 sm:grid-cols-3">
        {currency && (
          <>
            <form.Field name="amount">
              {(field) => (
                <TextField
                  field={field}
                  label={`Current ${currency} balance`}
                  hint={
                    balance
                      ? `Saved: ${formatMoney(Number(balance.amount), currency)} on ${balance.asOf}`
                      : 'Leave empty to forecast savings only'
                  }
                  inputMode="decimal"
                  autoComplete="off"
                />
              )}
            </form.Field>
            <form.Field name="asOf">
              {(field) => <TextField field={field} label="Balance date" type="date" max={today} />}
            </form.Field>
            <form.Field name="minimum">
              {(field) => (
                <TextField
                  field={field}
                  label={`Minimum ${currency} balance`}
                  hint="Optional: the risk analysis shows the chance of going below it"
                  inputMode="decimal"
                  autoComplete="off"
                />
              )}
            </form.Field>
          </>
        )}
        <form.Field name="inflationCountry">
          {(field) => (
            <TextField
              field={field}
              label="Inflation country"
              hint="Eurostat HICP for this country prices your spending"
              maxLength={2}
              autoComplete="off"
            />
          )}
        </form.Field>
      </fieldset>
      <p className="text-sm text-zinc-500">
        Transactions after the balance date are added to it, so it stays current as you import statements.
      </p>
      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={isPending}
          className="rounded-md bg-foreground px-4 py-2 text-sm font-medium text-background disabled:opacity-60"
        >
          {isPending ? 'Saving…' : 'Save settings'}
        </button>
        {error && (
          <p role="alert" className="text-sm text-red-600">
            {error.message}
          </p>
        )}
        {isSuccess && !error && <p className="text-sm text-zinc-500">Saved. Forecasts will update.</p>}
      </div>
    </form>
  );
}
