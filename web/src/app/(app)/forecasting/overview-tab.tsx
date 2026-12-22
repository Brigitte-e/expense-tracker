'use client';

import {
  useForecastControllerHistory,
  useForecastControllerLatest,
} from '@/lib/api/generated/endpoints/forecast/forecast';
import { useGoalsControllerList } from '@/lib/api/generated/endpoints/goals/goals';
import type { ForecastRunDto, GoalDto, HistoryMonthDto, SimulationDto } from '@/lib/api/generated/model';
import { formatMoney, formatOptionalMoney, formatRate, formatSignedMoney, UNCERTAINTY_LABEL } from '@/lib/forecast/format';
import { useSimulation } from '@/lib/forecast/simulation';
import { formatMonth } from '@/lib/statistics/format';
import { LoadError } from '../dashboard/load-error';
import type { Horizon } from './forecasting';
import { ChartTable, LineChart, type ChartBand, type ChartSeries } from './line-chart';
import { OneOffsSection } from './one-offs';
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
  const simulation = useSimulation(currency, horizon);
  const goals = useGoalsControllerList({ currency });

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
        <Tile label="Income this month" value={money(summary.nextMonthIncome)} hint={formatMonth(run.firstMonth)} />
        <Tile label="Expenses this month" value={money(summary.nextMonthExpenses)} />
        <Tile label="Savings this month" value={formatSignedMoney(summary.nextMonthSavings, currency)} />
        <Tile
          label={`Savings, ${Math.min(12, run.horizon)} months from ${formatMonth(run.firstMonth)}`}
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
          hint={summary.endBalance === null ? 'Set your balance in Settings' : undefined}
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
      {simulation.data ? (
        <RiskSection simulation={simulation.data} currency={currency} />
      ) : simulation.error && simulation.error.status !== 401 ? (
        <LoadError what="the risk analysis" error={simulation.error} retrying={simulation.isFetching} onRetry={() => void simulation.refetch()} />
      ) : (
        <p className="text-sm text-zinc-500">Simulating possible outcomes…</p>
      )}
      <SavingsChart
        run={run}
        optimistic={optimistic.data}
        pessimistic={pessimistic.data}
        simulation={simulation.data}
        goals={(goals.data ?? []).filter((goal) => goal.status === 'ACTIVE')}
        currency={currency}
      />

      {run.income.explanation && (
        <Section title="Income">
          <p className="text-sm">{run.income.explanation}</p>
        </Section>
      )}

      <OneOffsSection run={run} currency={currency} />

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

const QUALITY: Record<string, string> = {
  CALIBRATED: 'Ranges are based on at least 12 months of the models’ past errors.',
  INDICATIVE: 'Ranges rest on less than a year of the models’ past errors: treat them as indicative.',
  INSUFFICIENT: 'Too little history to estimate ranges or probabilities.',
};

const chance = (value: number | null | undefined) =>
  value === null || value === undefined ? '—' : value < 0.01 && value > 0 ? '<1%' : value > 0.99 && value < 1 ? '>99%' : formatRate(value).replace('.0%', '%');

/** Probabilistic view: how likely shortfalls are, from Monte Carlo simulations. */
function RiskSection({ simulation, currency }: { simulation: SimulationDto; currency: string }) {
  const first = simulation.months[0];
  const last = simulation.months[simulation.months.length - 1];
  const coverage90 = simulation.coverage?.find((row) => row.nominal === 0.9);
  return (
    <Section title="Risk">
      <p className="text-sm text-zinc-500">
        {QUALITY[simulation.quality]}{' '}
        {simulation.quality !== 'INSUFFICIENT' &&
          `From ${simulation.simulations.toLocaleString('en')} simulations of the ${simulation.scenarioName.toLowerCase()} forecast. Probabilities describe the variation seen in your history; they are not guarantees.`}
      </p>
      {first && last && (
        <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Tile
            label="Chance of spending more than you earn"
            value={chance(first.probabilityNegativeCashFlow)}
            hint={`In ${formatMonth(first.month)}`}
          />
          <Tile
            label="Chance of at least one such month"
            value={chance(simulation.risk.anyNegativeCashFlow)}
            hint={`Within ${simulation.horizon} months`}
          />
          <Tile
            label="Chance of savings below zero"
            value={chance(simulation.risk.negativeAccumulatedSavingsAtEnd)}
            hint={`Added up to ${formatMonth(last.month)}`}
          />
          <Tile
            label="Chance of going below your minimum balance"
            value={chance(simulation.risk.anyBelowMinimum)}
            hint={
              simulation.minimumBalance === null
                ? 'Set a balance and a minimum in Settings'
                : `Minimum ${formatMoney(simulation.minimumBalance, currency)}`
            }
          />
        </dl>
      )}
      {first && (
        <p className="text-sm">
          Savings in {formatMonth(first.month)}: most likely about {formatSignedMoney(first.savings.p50, currency)}; 8 in 10
          simulations fall between {formatSignedMoney(first.savings.p10, currency)} and {formatSignedMoney(first.savings.p90, currency)}.
        </p>
      )}
      <p className="text-xs text-zinc-500">
        {coverage90
          ? `Check against your history: 90% ranges built from earlier months contained ${chance(coverage90.observed)} of ${coverage90.count} later months.`
          : 'Not enough history yet to check how often past ranges contained the actual result.'}
      </p>
      <Warnings warnings={simulation.warnings} />
      <Assumptions items={simulation.assumptions} />
    </Section>
  );
}

function SavingsChart({
  run,
  optimistic,
  pessimistic,
  simulation,
  goals,
  currency,
}: {
  run: ForecastRunDto;
  optimistic: ForecastRunDto | undefined;
  pessimistic: ForecastRunDto | undefined;
  simulation: SimulationDto | undefined;
  goals: GoalDto[];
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
  const simulated = simulation && simulation.months.length === months.length ? simulation.months : null;
  if (simulated) {
    series.splice(1, 0, {
      key: 'median',
      label: 'Median of simulations',
      color: 'var(--chart-1)',
      values: simulated.map((m) => m.accumulatedSavings.p50),
      dashed: true,
    });
  }
  const bands: ChartBand[] = simulated
    ? [
        {
          key: 'p5-p95',
          label: '90% of simulations',
          color: 'var(--chart-1)',
          low: simulated.map((m) => m.accumulatedSavings.p5),
          high: simulated.map((m) => m.accumulatedSavings.p95),
          opacity: 0.1,
        },
        {
          key: 'p10-p90',
          label: '80% of simulations',
          color: 'var(--chart-1)',
          low: simulated.map((m) => m.accumulatedSavings.p10),
          high: simulated.map((m) => m.accumulatedSavings.p90),
          opacity: 0.18,
        },
      ]
    : [];
  // Goal targets as reference lines (they share the same savings, in priority
  // order). A goal far beyond the chart's own range would flatten everything
  // else, so it is named in the text instead.
  const plotted = [...series.flatMap((row) => row.values), ...bands.flatMap((band) => [...band.low, ...band.high])];
  const reach = Math.max(1, ...plotted.map((value) => Math.abs(value ?? 0)));
  const offChart: string[] = [];
  for (const goal of goals.slice(0, 3)) {
    const needed = goal.targetAmount - goal.allocatedAmount;
    if (needed > reach * 2) {
      offChart.push(`${goal.name} (${formatMoney(needed, currency)} still needed)`);
      continue;
    }
    series.push({ key: `goal-${goal.id}`, label: `Goal: ${goal.name}`, color: 'var(--chart-5)', values: months.map(() => needed), dashed: true });
  }
  const format = (value: number) => formatSignedMoney(value, currency);
  return (
    <Section title="Accumulated savings">
      <p className="text-sm text-zinc-500">
        Savings capacity added up from {formatMonth(run.firstMonth)}, starting at zero; this is not a bank balance.
        {hasBalance ? ' The liquid balance starts from your saved balance.' : ''}{' '}
        {simulated
          ? 'Shaded areas are prediction ranges from the simulations (statistical uncertainty). '
          : ''}
        The lower and higher inflation lines are scenario assumptions (scenario uncertainty), not official forecasts.
        {goals.length > offChart.length ? ' Goal lines show what each goal still needs.' : ''}
        {offChart.length > 0 ? ` Beyond this chart: ${offChart.join(', ')}.` : ''}
      </p>
      <LineChart months={months} series={series} bands={bands} format={format} label="Accumulated savings by month" />
      <ChartTable months={months} series={series} bands={bands} format={format} caption="Accumulated savings by month" />
    </Section>
  );
}
