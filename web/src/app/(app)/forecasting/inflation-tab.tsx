'use client';

import {
  useInflationControllerPersonal,
  useInflationControllerRealSpending,
} from '@/lib/api/generated/endpoints/inflation/inflation';
import type { PersonalInflationDto, RealSpendingDto } from '@/lib/api/generated/model';
import { formatMoney, formatRate, formatSignedMoney, formatSignedRate } from '@/lib/forecast/format';
import { formatMonth } from '@/lib/statistics/format';
import { LoadError } from '../dashboard/load-error';
import { ChartTable, LineChart, type ChartSeries } from './line-chart';
import { Assumptions, Section, Tile, Warnings } from './shared';

export function InflationTab({ currency }: { currency: string }) {
  const personal = useInflationControllerPersonal({ currency });
  const real = useInflationControllerRealSpending({ currency });

  if (!personal.data) {
    if (personal.error && personal.error.status !== 401) {
      return <LoadError what="inflation" error={personal.error} retrying={personal.isFetching} onRetry={() => void personal.refetch()} />;
    }
    return <p className="text-zinc-500">Loading inflation data…</p>;
  }
  const data = personal.data;
  const official = data.official;

  return (
    <div className="flex flex-col gap-6">
      <Warnings warnings={data.warnings} />
      <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Tile
          label="Your inflation (12 months)"
          value={formatRate(data.latest?.yearOverYear)}
          hint={data.latest ? `to ${formatMonth(data.latest.month)}` : 'Not enough data'}
        />
        <Tile label="Official inflation" value={formatRate(data.latest?.officialYearOverYear)} hint={official ? `${official.country}, Eurostat HICP` : undefined} />
        <Tile label="Price coverage" value={formatRate(data.coverage)} hint="Share of your spending with a price index" />
        <Tile
          label="Official data"
          value={official?.latestPeriod ? formatMonth(official.latestPeriod) : '—'}
          hint={official ? (official.stale ? 'Stale: newer figures are missing' : `Checked ${official.lastSuccessAt ? new Date(official.lastSuccessAt).toLocaleDateString('en') : 'never'}`) : undefined}
        />
      </dl>
      <PersonalChart data={data} />
      <Contributions data={data} currency={currency} />
      {real.data && <RealSpending data={real.data} currency={currency} />}
      {real.error && real.error.status !== 401 && (
        <LoadError what="real spending" error={real.error} retrying={real.isFetching} onRetry={() => void real.refetch()} />
      )}
      <Assumptions items={data.assumptions} />
    </div>
  );
}

function PersonalChart({ data }: { data: PersonalInflationDto }) {
  const points = data.points.filter((point) => point.yearOverYear !== null || point.officialYearOverYear !== null).slice(-36);
  if (points.length === 0) return null;
  const months = points.map((point) => point.month);
  const series: ChartSeries[] = [
    { key: 'personal', label: 'Your inflation', color: 'var(--chart-1)', values: points.map((p) => p.yearOverYear) },
    { key: 'official', label: 'Official inflation', color: 'var(--chart-2)', values: points.map((p) => p.officialYearOverYear), dashed: true },
  ];
  return (
    <Section title="Inflation over 12 months">
      <p className="text-sm text-zinc-500">
        Your inflation weighs official category price changes by how you spend (basket {data.basketMonths[0] && formatMonth(data.basketMonths[0])} –{' '}
        {data.referenceMonth && formatMonth(data.referenceMonth)}). It measures prices, not how much you buy.
      </p>
      <LineChart months={months} series={series} format={formatRate} label="Personal and official inflation" />
      <ChartTable months={months} series={series} format={formatRate} caption="Personal and official inflation" />
    </Section>
  );
}

function Contributions({ data, currency }: { data: PersonalInflationDto; currency: string }) {
  const rows = [...data.contributions].sort((a, b) => b.weight - a.weight);
  if (rows.length === 0) return null;
  const spend = new Map(data.weights.map((row) => [row.category, row.spend]));
  return (
    <Section title="What drives your inflation">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm tabular-nums">
          <caption className="sr-only">Inflation by category</caption>
          <thead className="border-b border-zinc-200 text-zinc-500 dark:border-zinc-800">
            <tr>
              <th scope="col" className="py-2 pr-4 font-medium">Category</th>
              <th scope="col" className="py-2 pr-4 text-right font-medium">Basket spending</th>
              <th scope="col" className="py-2 pr-4 text-right font-medium">Weight</th>
              <th scope="col" className="py-2 pr-4 text-right font-medium">Category inflation</th>
              <th scope="col" className="py-2 pr-4 text-right font-medium">Contribution</th>
              <th scope="col" className="py-2 font-medium">Price index</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
            {rows.map((row) => (
              <tr key={row.category}>
                <th scope="row" className="py-2 pr-4 font-normal">{row.category}</th>
                <td className="py-2 pr-4 text-right">{formatMoney(spend.get(row.category) ?? 0, currency)}</td>
                <td className="py-2 pr-4 text-right">{formatRate(row.weight)}</td>
                <td className="py-2 pr-4 text-right">{formatRate(row.categoryInflation)}</td>
                <td className="py-2 pr-4 text-right">{formatSignedRate(row.contribution)}</td>
                <td className="py-2 text-zinc-500">
                  {row.usedCode ?? '—'} · {row.priceSource.toLowerCase().replace('_', ' ')}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-zinc-500">Contributions are in percentage points and add up to your inflation.</p>
    </Section>
  );
}

function RealSpending({ data, currency }: { data: RealSpendingDto; currency: string }) {
  const total = data.changes.find((row) => row.category === 'TOTAL');
  if (!total || data.periodBefore.length === 0) return null;
  const rows = data.changes.filter((row) => row.category !== 'TOTAL').sort((a, b) => Math.abs(b.nominalChange) - Math.abs(a.nominalChange));
  const money = (value: number) => formatSignedMoney(value, currency);
  return (
    <Section title="Why spending changed">
      <p className="text-sm text-zinc-500">
        Average monthly spending in {formatMonth(data.periodAfter[0])} – {formatMonth(data.periodAfter.at(-1)!)} compared with{' '}
        {formatMonth(data.periodBefore[0])} – {formatMonth(data.periodBefore.at(-1)!)}, split into price changes and real changes. Real
        change is a proxy for how your consumption changed, not an exact count of what you bought.
      </p>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm tabular-nums">
          <caption className="sr-only">Spending change split into inflation and real change</caption>
          <thead className="border-b border-zinc-200 text-zinc-500 dark:border-zinc-800">
            <tr>
              <th scope="col" className="py-2 pr-4 font-medium">Category</th>
              <th scope="col" className="py-2 pr-4 text-right font-medium">Before</th>
              <th scope="col" className="py-2 pr-4 text-right font-medium">After</th>
              <th scope="col" className="py-2 pr-4 text-right font-medium">Change</th>
              <th scope="col" className="py-2 pr-4 text-right font-medium">From prices</th>
              <th scope="col" className="py-2 text-right font-medium">Real change</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
            {[...rows, total].map((row) => (
              <tr key={row.category} className={row.category === 'TOTAL' ? 'font-semibold' : ''}>
                <th scope="row" className="py-2 pr-4 font-normal">{row.category === 'TOTAL' ? 'All spending' : row.category}</th>
                <td className="py-2 pr-4 text-right">{formatMoney(row.nominalBefore, currency)}</td>
                <td className="py-2 pr-4 text-right">{formatMoney(row.nominalAfter, currency)}</td>
                <td className="py-2 pr-4 text-right">{money(row.nominalChange)}</td>
                <td className="py-2 pr-4 text-right">{money(row.inflationImpact)}</td>
                <td className="py-2 text-right">{money(row.realChange)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Warnings warnings={data.warnings.filter((warning) => warning.code === 'NOT_INFLATION_ADJUSTED' || warning.code === 'PRICE_MISSING')} />
    </Section>
  );
}
