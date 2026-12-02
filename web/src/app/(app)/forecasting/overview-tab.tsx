'use client';

import {
  useForecastControllerHistory,
  useForecastControllerLatest,
} from '@/lib/api/generated/endpoints/forecast/forecast';
import type { ForecastRunDto, HistoryMonthDto } from '@/lib/api/generated/model';
import { formatMoney, formatOptionalMoney, formatRate, formatSignedMoney, UNCERTAINTY_LABEL } from '@/lib/forecast/format';
import { formatMonth } from '@/lib/statistics/format';
import { LoadError } from '../dashboard/load-error';
import type { Horizon } from './forecasting';
import { ChartTable, LineChart, type ChartSeries } from './line-chart';
import { Assumptions, RunStatus, Section, Tile, Warnings } from './shared';

/** History months shown before the forecast. */
const HISTORY_MONTHS = 12;

export function useForecast(currency: string, horizon: Horizon, scenario?: string) {
  return useForecastControllerLatest(
    { currency, horizon, ...(scenario && { scenario }) },
    { query: { staleTime: 60_000 } },
  );
}

export function OverviewTab({ currency, horizon }: { currency: string; horizon: Horizon }) {
  const baseline = useForecast(currency, horizon);
  const optimistic = useForecast(currency, horizon, 'OPTIMISTIC');
  const pessimistic = useForecast(currency, horizon, 'PESSIMISTIC');
  const history = useForecastControllerHistory({ currency });

  if (!baseline.data) {
    if (baseline.error && baseline.error.status !== 401) {
      return (
        <LoadError what="the forecast" error={baseline.error} retrying={baseline.isFetching} onRetry={() => void baseline.refetch()} />
      );
    }
    return <p className="text-zinc-500">Calculating the forecast…</p>;
  }

  const run = baseline.data;
  if (run.months.length === 0 || run.dataQuality === 'NONE') {
    return (
      <>
        <Warnings warnings={run.warnings} />
        <p className="text-zinc-500">There is not enough complete history to forecast yet. Import more statements.</p>
      </>
    );
  }

  const money = (value: number) => formatMoney(value, currency);
  const { summary } = run;
  const last = run.months[run.months.length - 1];

  return (
    <div className="flex flex-col gap-6">
      <RunStatus run={run} />
      <Warnings warnings={run.warnings} />

      <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Tile label="Income next month" value={money(summary.nextMonthIncome)} hint={formatMonth(run.firstMonth)} />
        <Tile label="Expenses next month" value={money(summary.nextMonthExpenses)} />
        <Tile label="Savings next month" value={formatSignedMoney(summary.nextMonthSavings, currency)} />
        <Tile
          label={`Savings, next ${Math.min(12, run.horizon)} months`}
          value={formatSignedMoney(summary.annualSavings, currency)}
          hint={`Savings rate ${formatRate(summary.averageSavingsRate)}`}
        />
        <Tile
          label="Personal inflation"
          value={formatRate(summary.personalInflation)}
          hint={`Official: ${formatRate(summary.officialInflation)}`}
        />
        <Tile
          label={`Balance in ${formatMonth(last.month)}`}
          value={formatOptionalMoney(summary.endBalance, currency)}
          hint={summary.endBalance === null ? 'Set your balance in the settings below' : undefined}
        />
        <Tile
          label="In today’s money"
          value={formatOptionalMoney(summary.endRealBalance, currency)}
          hint="Purchasing power after projected inflation"
        />
        <Tile
          label="Projected inflation cost"
          value={money(summary.totalInflationImpact)}
          hint={`Over ${run.horizon} months, vs. no further price rises`}
        />
      </dl>

      {summary.firstNegativeBalanceMonth && (
        <p role="alert" className="rounded-md border border-red-300 p-3 text-sm text-red-700 dark:border-red-900 dark:text-red-300">
          Your balance is projected to go below zero in {formatMonth(summary.firstNegativeBalanceMonth)} (shortfall up to{' '}
          {formatOptionalMoney(summary.maxShortfall, currency)}).
        </p>
      )}

      <CashFlowChart run={run} history={history.data ?? []} currency={currency} />
      <SavingsChart
        run={run}
        optimistic={optimistic.data}
        pessimistic={pessimistic.data}
        currency={currency}
      />

      {run.income.explanation && (
        <Section title="Income">
          <p className="text-sm">{run.income.explanation}</p>
        </Section>
      )}

      <Assumptions items={run.assumptions} />
    </div>
  );
}

function CashFlowChart({ run, history, currency }: { run: ForecastRunDto; history: HistoryMonthDto[]; currency: string }) {
  const past = history.filter((month) => month.month < run.firstMonth).slice(-HISTORY_MONTHS);
  const months = [...past.map((month) => month.month), ...run.months.map((month) => month.month)];
  const boundary = past.length;
  // Incomplete and missing months are shown as gaps, not as low or zero values.
  const actual = (key: 'income' | 'expenses' | 'savings') => [
    ...past.map((month) => (month.status === 'COMPLETE' ? month[key] : null)),
    ...run.months.map(() => null),
  ];
  const forecast = (key: 'income' | 'expenses' | 'savings') => [
    ...past.map((_, index) => (index === past.length - 1 && past[index].status === 'COMPLETE' ? past[index][key] : null)),
    ...run.months.map((month) => month[key]),
  ];
  const series: ChartSeries[] = [
    { key: 'income', label: 'Income', color: 'var(--color-chart-income)', values: actual('income') },
    { key: 'expenses', label: 'Expenses', color: 'var(--color-chart-expenses)', values: actual('expenses') },
    { key: 'savings', label: 'Savings', color: 'var(--chart-3)', values: actual('savings') },
    { key: 'income-f', label: 'Income (forecast)', color: 'var(--color-chart-income)', values: forecast('income'), dashed: true },
    { key: 'expenses-f', label: 'Expenses (forecast)', color: 'var(--color-chart-expenses)', values: forecast('expenses'), dashed: true },
    { key: 'savings-f', label: 'Savings (forecast)', color: 'var(--chart-3)', values: forecast('savings'), dashed: true },
  ];
  const format = (value: number) => formatMoney(value, currency);
  return (
    <Section title={`Cash flow: actual and forecast (${currency})`}>
      <p className="text-sm text-zinc-500">
        Solid lines are actual complete months; dashed lines are the forecast. Gaps are months with incomplete or missing
        statements. {UNCERTAINTY_LABEL[run.months[run.months.length - 1].uncertainty]} at the far end.
      </p>
      <LineChart months={months} series={series} boundary={boundary} format={format} label="Income, expenses and savings by month" />
      <ChartTable months={months} series={series} boundary={boundary} format={format} caption="Income, expenses and savings by month" />
    </Section>
  );
}

function SavingsChart({
  run,
  optimistic,
  pessimistic,
  currency,
}: {
  run: ForecastRunDto;
  optimistic: ForecastRunDto | undefined;
  pessimistic: ForecastRunDto | undefined;
  currency: string;
}) {
  const months = run.months.map((month) => month.month);
  const align = (other: ForecastRunDto | undefined, pick: (month: ForecastRunDto['months'][number]) => number | null) =>
    months.map((month) => {
      const row = other?.months.find((candidate) => candidate.month === month);
      return row ? pick(row) : null;
    });
  const hasBalance = run.months[0].liquidBalance !== null;
  const series: ChartSeries[] = [
    { key: 'baseline', label: 'Accumulated savings (baseline)', color: 'var(--chart-1)', values: run.months.map((m) => m.accumulatedSavings) },
    { key: 'optimistic', label: 'Lower inflation', color: 'var(--chart-3)', values: align(optimistic, (m) => m.accumulatedSavings), dashed: true },
    { key: 'pessimistic', label: 'Higher inflation', color: 'var(--chart-8)', values: align(pessimistic, (m) => m.accumulatedSavings), dashed: true },
    ...(hasBalance
      ? [
          { key: 'balance', label: 'Liquid balance', color: 'var(--chart-7)', values: run.months.map((m) => m.liquidBalance) },
          { key: 'real', label: 'Balance in today’s money', color: 'var(--chart-4)', values: run.months.map((m) => m.realLiquidBalance), dashed: true },
        ]
      : []),
  ];
  const format = (value: number) => formatSignedMoney(value, currency);
  return (
    <Section title="Accumulated savings">
      <p className="text-sm text-zinc-500">
        Savings capacity added up from {formatMonth(run.firstMonth)}, starting at zero; this is not a bank balance.
        {hasBalance ? ' The liquid balance starts from your saved balance.' : ''} The lower and higher inflation lines are
        scenario assumptions, not official forecasts or prediction intervals.
      </p>
      <LineChart months={months} series={series} format={format} label="Accumulated savings by month" />
      <ChartTable months={months} series={series} format={format} caption="Accumulated savings by month" />
    </Section>
  );
}
