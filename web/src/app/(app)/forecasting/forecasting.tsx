'use client';

import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useId } from 'react';
import { useInflationControllerCurrencies } from '@/lib/api/generated/endpoints/inflation/inflation';
import { LoadError } from '../dashboard/load-error';
import { CategoriesTab } from './categories-tab';
import { GoalsTab } from './goals-tab';
import { InflationTab } from './inflation-tab';
import { OverviewTab } from './overview-tab';
import { RecurringTab } from './recurring-tab';
import { ScenariosTab } from './scenarios-tab';
import { SettingsTab } from './settings-tab';

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'categories', label: 'Categories' },
  { id: 'inflation', label: 'Inflation' },
  { id: 'recurring', label: 'Recurring payments' },
  { id: 'scenarios', label: 'Scenarios' },
  { id: 'goals', label: 'Goals' },
] as const;
type TabId = (typeof TABS)[number]['id'];

/** Top-level sections: the forecasts themselves, and the settings that apply to all of them. */
const SECTIONS = [
  { id: 'general', label: 'General' },
  { id: 'settings', label: 'Settings' },
] as const;
type SectionId = (typeof SECTIONS)[number]['id'];

export const HORIZONS = [1, 3, 6, 12, 24, 36, 60] as const;
export type Horizon = (typeof HORIZONS)[number];

/**
 * Forecasts are made per currency, and only for currencies with official
 * inflation data. Currency, tab and horizon live in the URL.
 */
export function Forecasting() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const { data: currencies, error, refetch, isFetching } = useInflationControllerCurrencies();

  if (!currencies) {
    if (error && error.status !== 401) {
      return <LoadError what="your currencies" error={error} retrying={isFetching} onRetry={() => void refetch()} />;
    }
    return <p className="text-zinc-500">Loading…</p>;
  }

  const supported = currencies.filter((row) => row.supported);
  const unsupported = currencies.filter((row) => !row.supported);

  if (currencies.length === 0) {
    return (
      <p className="text-zinc-500">
        No transactions yet.{' '}
        <Link href="/transactions" className="text-foreground underline">
          Import a bank statement
        </Link>{' '}
        to get a forecast.
      </p>
    );
  }

  const set = (changes: Record<string, string>) => {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(changes)) next.set(key, value);
    router.replace(`${pathname}?${next}`, { scroll: false });
  };

  const currency = supported.find((row) => row.currency === params.get('currency'))?.currency ?? supported[0]?.currency;
  // Without a forecastable currency, settings is the only useful section (to change the inflation country).
  const section: SectionId = !currency
    ? 'settings'
    : (SECTIONS.find((item) => item.id === params.get('section'))?.id ?? 'general');
  const tab: TabId = TABS.find((item) => item.id === params.get('tab'))?.id ?? 'overview';
  const requestedHorizon = Number(params.get('horizon'));
  const horizon: Horizon = (HORIZONS as readonly number[]).includes(requestedHorizon) ? (requestedHorizon as Horizon) : 12;

  return (
    <div className="flex flex-col gap-6">
      {unsupported.length > 0 && (
        <p className="rounded-md border border-zinc-200 p-3 text-sm text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
          Not forecast: {unsupported.map((row) => row.currency).join(', ')}. Forecasts need an official inflation series,
          and only {supported.length ? supported.map((row) => row.currency).join(', ') : 'your inflation country’s currency'}{' '}
          has one.
        </p>
      )}

      <nav aria-label="Forecasting" className="border-b border-zinc-200 dark:border-zinc-800">
        <ul className="-mb-px flex gap-1 overflow-x-auto">
          {SECTIONS.map((item) => (
            <li key={item.id}>
              <TabButton
                label={item.label}
                active={item.id === section}
                disabled={item.id === 'general' && !currency}
                onClick={() => set({ section: item.id })}
              />
            </li>
          ))}
        </ul>
      </nav>

      {!currency && (
        <p className="text-zinc-500">
          None of your currencies has official inflation data for your inflation country. Change the country below.
        </p>
      )}

      {currency && (
        <div className="flex flex-wrap items-end gap-4">
          {supported.length > 1 && (
            <Select
              label="Currency"
              value={currency}
              options={supported.map((row) => ({ value: row.currency, label: row.currency }))}
              onChange={(value) => set({ currency: value })}
            />
          )}
          {section === 'general' && (
            <Select
              label="Horizon"
              value={String(horizon)}
              options={HORIZONS.map((value) => ({ value: String(value), label: `${value} month${value === 1 ? '' : 's'}` }))}
              onChange={(value) => set({ horizon: value })}
            />
          )}
        </div>
      )}

      {currency && section === 'general' && (
        <>
          <nav aria-label="Forecast views">
            <ul className="flex gap-1 overflow-x-auto">
              {TABS.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    aria-current={item.id === tab ? 'page' : undefined}
                    onClick={() => set({ tab: item.id })}
                    className={`rounded-md px-3 py-1.5 text-sm font-medium whitespace-nowrap ${
                      item.id === tab
                        ? 'bg-zinc-100 text-foreground dark:bg-zinc-800'
                        : 'text-zinc-600 hover:text-foreground dark:text-zinc-400'
                    }`}
                  >
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>
          </nav>

          {tab === 'overview' && <OverviewTab currency={currency} horizon={horizon} />}
          {tab === 'categories' && <CategoriesTab currency={currency} horizon={horizon} />}
          {tab === 'inflation' && <InflationTab currency={currency} />}
          {tab === 'recurring' && <RecurringTab currency={currency} />}
          {tab === 'scenarios' && <ScenariosTab currency={currency} horizon={horizon} />}
          {tab === 'goals' && <GoalsTab currency={currency} />}
        </>
      )}

      {section === 'settings' && <SettingsTab currency={currency} />}
    </div>
  );
}

function TabButton({
  label,
  active,
  disabled,
  onClick,
}: {
  label: string;
  active: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-current={active ? 'page' : undefined}
      disabled={disabled}
      onClick={onClick}
      className={`border-b-2 px-4 py-2 text-sm font-semibold whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50 ${
        active ? 'border-foreground text-foreground' : 'border-transparent text-zinc-600 hover:text-foreground dark:text-zinc-400'
      }`}
    >
      {label}
    </button>
  );
}

function Select({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-[38px] rounded-md border border-zinc-300 bg-background px-3 text-sm outline-none focus:border-foreground dark:border-zinc-700"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}
