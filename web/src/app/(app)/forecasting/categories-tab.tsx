'use client';

import { useForecastControllerAccuracy } from '@/lib/api/generated/endpoints/forecast/forecast';
import type { CategoryModelDto } from '@/lib/api/generated/model';
import { formatMoney, formatRate, formatSignedMoney } from '@/lib/forecast/format';
import { formatMonth } from '@/lib/statistics/format';
import { LoadError } from '../dashboard/load-error';
import type { Horizon } from './forecasting';
import { useForecast } from './overview-tab';
import { RunStatus, Section, Warnings } from './shared';

export function CategoriesTab({ currency, horizon }: { currency: string; horizon: Horizon }) {
  const { data: run, error, refetch, isFetching } = useForecast(currency, horizon);
  if (!run) {
    if (error && error.status !== 401) {
      return <LoadError what="the forecast" error={error} retrying={isFetching} onRetry={() => void refetch()} />;
    }
    return <p className="text-zinc-500">Calculating the forecast…</p>;
  }
  if (run.months.length === 0) return <Warnings warnings={run.warnings} />;

  const first = run.months[0];
  const money = (value: number) => formatMoney(value, currency);
  const rows = run.categories
    .map((model) => {
      const next = first.categories.find((row) => row.category === model.category);
      const inflation = run.months.reduce(
        (sum, month) => sum + (month.categories.find((row) => row.category === model.category)?.inflationImpact ?? 0),
        0,
      );
      return { model, next, inflation };
    })
    .filter((row) => row.next && (row.next.total !== 0 || row.model.recentRealMean !== 0))
    .sort((a, b) => (b.next?.total ?? 0) - (a.next?.total ?? 0));

  return (
    <div className="flex flex-col gap-6">
      <RunStatus run={run} />
      <Section title={`Expenses by category, ${formatMonth(run.firstMonth)}`}>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm tabular-nums">
            <caption className="sr-only">Predicted expenses by category</caption>
            <thead className="border-b border-zinc-200 text-zinc-500 dark:border-zinc-800">
              <tr>
                <th scope="col" className="py-2 pr-4 font-medium">Category</th>
                <th scope="col" className="py-2 pr-4 text-right font-medium">Recent average*</th>
                <th scope="col" className="py-2 pr-4 text-right font-medium">Predicted</th>
                <th scope="col" className="py-2 pr-4 text-right font-medium">Trend</th>
                <th scope="col" className="py-2 pr-4 text-right font-medium">Inflation / yr</th>
                <th scope="col" className="py-2 pr-4 text-right font-medium">Inflation cost ({run.horizon} mo)</th>
                <th scope="col" className="py-2 pr-4 font-medium">Model</th>
                <th scope="col" className="py-2 text-right font-medium">Typical error</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {rows.map(({ model, next, inflation }) => (
                <tr key={model.category} className="align-top">
                  <th scope="row" className="py-2 pr-4 font-normal">
                    <CategoryDetails model={model} runId={run.id} />
                  </th>
                  <td className="py-2 pr-4 text-right">{money(model.recentRealMean)}</td>
                  <td className="py-2 pr-4 text-right font-medium">{money(next!.total)}</td>
                  <td className="py-2 pr-4 text-right">{formatSignedMoney(next!.trendImpact, currency)}</td>
                  <td className="py-2 pr-4 text-right">{formatRate(next!.annualInflationRate)}</td>
                  <td className="py-2 pr-4 text-right">{money(inflation)}</td>
                  <td className="py-2 pr-4">
                    {model.modelLabel ?? (next!.fixed > 0 ? 'Fixed payments only' : '—')}
                    {model.fallback && <span className="text-zinc-500"> (fallback)</span>}
                  </td>
                  <td className="py-2 text-right">
                    {model.mae === null ? '—' : money(model.mae)}
                    {model.wape !== null && <span className="block text-xs text-zinc-500">{formatRate(model.wape)} of actual</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-zinc-500">
          * Average of the last 12 complete months of non-recurring spending at {run.referenceMonth ? formatMonth(run.referenceMonth) : 'current'}{' '}
          prices. Typical error is the mean absolute error when the model predicted past months it had not seen.
        </p>
      </Section>
    </div>
  );
}

function CategoryDetails({ model, runId }: { model: CategoryModelDto; runId: string | null }) {
  return (
    <details>
      <summary className="cursor-pointer">{model.category}</summary>
      <div className="mt-2 flex max-w-xl flex-col gap-2 text-zinc-600 dark:text-zinc-400">
        <p>{model.explanation}</p>
        {model.selectionReason && <p>Why this model: {model.selectionReason}</p>}
        <p>
          Prices: {model.inflationCode ?? 'none'} ({model.inflationSource.toLowerCase().replace('_', ' ')}), starting at{' '}
          {formatRate(model.startAnnualRate)} a year.
        </p>
        {runId && model.modelId && <Evaluations runId={runId} category={model.category} />}
      </div>
    </details>
  );
}

function Evaluations({ runId, category }: { runId: string; category: string }) {
  const { data, error, refetch, isFetching } = useForecastControllerAccuracy(runId);
  if (!data) {
    return error ? <LoadError what="model accuracy" error={error} retrying={isFetching} onRetry={() => void refetch()} /> : null;
  }
  const rows = data.filter((row) => row.series === category && row.validationCount > 0).sort((a, b) => (a.mae ?? 0) - (b.mae ?? 0));
  if (rows.length === 0) return null;
  return (
    <table className="text-xs tabular-nums">
      <caption className="text-left">Models compared on {rows[0].validationCount} past months</caption>
      <thead>
        <tr>
          <th scope="col" className="pr-3 text-left font-medium">Model</th>
          <th scope="col" className="pr-3 text-right font-medium">MAE</th>
          <th scope="col" className="pr-3 text-right font-medium">RMSE</th>
          <th scope="col" className="text-right font-medium">Bias</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.modelId} className={row.selected ? 'font-semibold text-foreground' : ''}>
            <td className="pr-3">{row.label}{row.selected ? ' ✓' : ''}</td>
            <td className="pr-3 text-right">{row.mae?.toFixed(2) ?? '—'}</td>
            <td className="pr-3 text-right">{row.rmse?.toFixed(2) ?? '—'}</td>
            <td className="text-right">{row.bias?.toFixed(2) ?? '—'}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

