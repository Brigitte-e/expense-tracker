'use client';

import type { ForecastRunDto, WarningDto } from '@/lib/api/generated/model';
import { DATA_QUALITY_LABEL } from '@/lib/forecast/format';
import { formatMonth } from '@/lib/statistics/format';

export function Section({ title, children, actions }: { title: string; children: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4 rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-semibold">{title}</h2>
        {actions}
      </header>
      {children}
    </section>
  );
}

export function Tile({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="flex flex-col gap-1 rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
      <dt className="text-sm text-zinc-500">{label}</dt>
      <dd className="text-xl font-semibold tabular-nums">{value}</dd>
      {hint && <dd className="text-xs text-zinc-500">{hint}</dd>}
    </div>
  );
}

/** Freshness, data quality and training window of a run. */
export function RunStatus({ run }: { run: ForecastRunDto }) {
  return (
    <p className="text-sm text-zinc-600 dark:text-zinc-400">
      {run.fresh ? 'Up to date' : 'Out of date'}
      {' · '}
      {DATA_QUALITY_LABEL[run.dataQuality] ?? run.dataQuality}
      {run.trainingFrom && run.trainingTo && (
        <>
          {' · '}learned from {run.trainingMonths} complete months ({formatMonth(run.trainingFrom)} – {formatMonth(run.trainingTo)})
        </>
      )}
      {run.completedAt && <> · computed {new Date(run.completedAt).toLocaleString('en')}</>}
    </p>
  );
}

const PROMINENT = new Set([
  'REFRESH_FAILED',
  'NO_DATA',
  'LIMITED_HISTORY',
  'FORECAST_GAP',
  'STALE_HISTORY',
  'HIGH_UNCERTAINTY_HORIZON',
  'NO_OFFICIAL_INFLATION',
  'STALE_INFLATION_DATA',
  'INFLATION_SYNC_FAILED',
  'MISSING_BALANCE',
  'ONE_OFF_EXCLUDED',
  'SPENDING_LEVEL_SHIFT',
  'TOP_DOWN_SPENDING',
]);

/** Data-quality warnings; the important ones first and always visible. */
export function Warnings({ warnings }: { warnings: WarningDto[] }) {
  if (warnings.length === 0) return null;
  const unique = warnings.filter((warning, index) => warnings.findIndex((other) => other.code === warning.code) === index);
  const prominent = unique.filter((warning) => PROMINENT.has(warning.code));
  const other = unique.filter((warning) => !PROMINENT.has(warning.code));
  return (
    <div className="flex flex-col gap-2 text-sm">
      {prominent.length > 0 && (
        <ul role="status" className="flex flex-col gap-1 rounded-md border border-amber-300 bg-amber-50 p-3 text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
          {prominent.map((warning) => (
            <li key={warning.code}>{warning.message}</li>
          ))}
        </ul>
      )}
      {other.length > 0 && (
        <details>
          <summary className="cursor-pointer text-zinc-600 dark:text-zinc-400">{other.length} more data note(s)</summary>
          <ul className="mt-2 list-disc pl-5 text-zinc-600 dark:text-zinc-400">
            {other.map((warning) => (
              <li key={warning.code}>
                {warning.message}
                {warning.months?.length ? ` (${warning.months.join(', ')})` : ''}
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

export function Assumptions({ items }: { items: string[] }) {
  if (items.length === 0) return null;
  return (
    <details className="text-sm">
      <summary className="cursor-pointer text-zinc-600 dark:text-zinc-400">How this forecast is made</summary>
      <ul className="mt-2 list-disc pl-5 text-zinc-600 dark:text-zinc-400">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </details>
  );
}
