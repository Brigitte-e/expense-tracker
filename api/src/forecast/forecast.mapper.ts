import { minorToCents, parseMinor, roundRate } from '../forecasting/core/money';
import type { OneOffPurchase } from '../forecasting/core/oneoff/one-offs';
import type { CategoryMonthForecast, MonthForecast } from '../forecasting/core/projection/engine';

/** The part of a month forecast that is stored (simulation inputs are not). */
type StoredCategoryMonth = Omit<CategoryMonthForecast, 'priceFactor'>;
type StoredMonth = Omit<MonthForecast, 'incomeLoss' | 'categories'> & { categories: StoredCategoryMonth[] };
import type { ScenarioComparison } from '../forecasting/core/scenario/scenario';
import type { ResolvedForecastSettings } from '../forecasting/forecast-settings';
import type { ScenarioForecast } from './forecast-engine.service';
import type { RunSummary } from './forecast-runs.repository';
import type { StoredScenario } from './forecast-scenarios.service';
import type {
  ForecastMonthDto,
  ForecastRunDto,
  ForecastRunListItemDto,
  ForecastSettingsDto,
  ForecastSummaryDto,
  ModelEvaluationDto,
  OneOffPurchaseDto,
  ScenarioComparisonDto,
  ScenarioDto,
} from './forecast.dto';
import type { RunHandle } from './forecast.service';

const cents = (minor: number) => minorToCents(minor);
const optionalCents = (minor: number | null) => (minor === null ? null : minorToCents(minor));
const rate = (value: number | null) => (value === null ? null : roundRate(value));
const minor = (value: string | null) => (value === null ? null : parseMinor(value));

export function uncertaintyFor(step: number): string {
  if (step <= 3) return 'LOW';
  if (step <= 12) return 'MEDIUM';
  if (step <= 24) return 'HIGH';
  return 'VERY_HIGH';
}

function monthDto(month: StoredMonth): ForecastMonthDto {
  return {
    month: month.month,
    step: month.step,
    uncertainty: uncertaintyFor(month.step),
    income: cents(month.incomeMinor),
    fixedIncome: cents(month.fixedIncomeMinor),
    variableIncome: cents(month.variableIncomeMinor),
    oneTimeIncome: cents(month.oneTimeIncomeMinor),
    expenses: cents(month.expensesMinor),
    fixedExpenses: cents(month.fixedExpensesMinor),
    variableExpenses: cents(month.variableExpensesMinor),
    expensesWithoutInflation: cents(month.expensesWithoutInflationMinor),
    inflationImpact: cents(month.inflationImpactMinor),
    savings: cents(month.savingsMinor),
    savingsRate: rate(month.savingsRate),
    accumulatedSavings: cents(month.accumulatedSavingsMinor),
    otherCashFlows: cents(month.otherCashFlowsMinor),
    netCashFlow: cents(month.netCashFlowMinor),
    liquidBalance: optionalCents(month.liquidBalanceMinor),
    realLiquidBalance: optionalCents(month.realLiquidBalanceMinor),
    liquidBalanceWithoutInflation: optionalCents(month.liquidBalanceWithoutInflationMinor),
    personalPriceLevel: rate(month.personalPriceLevel),
    personalInflation: rate(month.personalInflation),
    categories: month.categories.map((row) => ({
      category: row.category,
      fixed: cents(row.fixedMinor),
      variableRecurring: cents(row.variableRecurringMinor),
      variableReal: cents(row.variableRealMinor),
      variableNominal: cents(row.variableNominalMinor),
      oneTime: cents(row.oneTimeMinor),
      total: cents(row.totalMinor),
      totalWithoutInflation: cents(row.totalWithoutInflationMinor),
      inflationImpact: cents(row.inflationImpactMinor),
      trendImpact: cents(row.trendImpactMinor),
      annualInflationRate: rate(row.annualInflationRate),
      intermittent: row.intermittent,
    })),
  };
}

/** Headline numbers derived from the months (12 months or the horizon). */
export function summarize(months: readonly StoredMonth[], summary: RunSummary): ForecastSummaryDto {
  const first = months[0];
  const year = months.slice(0, 12);
  const savings = year.reduce((sum, month) => sum + month.savingsMinor, 0);
  const income = year.reduce((sum, month) => sum + month.incomeMinor, 0);
  const balances = months.map((month) => month.liquidBalanceMinor).filter((value): value is number => value !== null);
  const negativeBalance = months.find((month) => month.liquidBalanceMinor !== null && month.liquidBalanceMinor < 0);
  const lowest = balances.length ? Math.min(...balances) : null;
  const last = months[months.length - 1];
  return {
    nextMonthIncome: cents(first?.incomeMinor ?? 0),
    nextMonthExpenses: cents(first?.expensesMinor ?? 0),
    nextMonthSavings: cents(first?.savingsMinor ?? 0),
    annualSavings: cents(savings),
    averageMonthlySavings: cents(year.length ? savings / year.length : 0),
    averageSavingsRate: income > 0 ? roundRate(savings / income) : null,
    negativeMonths: months.filter((month) => month.savingsMinor < 0).length,
    firstNegativeBalanceMonth: negativeBalance?.month ?? null,
    maxShortfall: lowest !== null && lowest < 0 ? cents(-lowest) : null,
    endBalance: optionalCents(last?.liquidBalanceMinor ?? null),
    endRealBalance: optionalCents(last?.realLiquidBalanceMinor ?? null),
    totalInflationImpact: cents(months.reduce((sum, month) => sum + month.inflationImpactMinor, 0)),
    personalInflation: rate(summary.personalInflation.yearOverYear),
    officialInflation: rate(summary.personalInflation.official),
  };
}

interface RunMeta {
  id: string | null;
  currency: string;
  status: string;
  fresh: boolean;
  refreshError: string | null;
  horizon: number;
  asOf: string;
  firstMonth: string;
  origin: string | null;
  referenceMonth: string | null;
  trainingFrom: string | null;
  trainingTo: string | null;
  trainingMonths: number;
  dataQuality: string;
  modelVersion: string;
  createdAt: string | null;
  completedAt: string | null;
}

function runDto(meta: RunMeta, months: StoredMonth[], summary: RunSummary): ForecastRunDto {
  const warnings = [...summary.warnings];
  if (meta.refreshError) {
    warnings.unshift({
      code: 'REFRESH_FAILED',
      message: `The forecast could not be refreshed (${meta.refreshError}); showing the run from ${meta.completedAt ?? meta.asOf}.`,
    });
  }
  return {
    ...meta,
    scenario: summary.scenario,
    startingBalance: optionalCents(summary.startingBalanceMinor),
    summary: summarize(months, summary),
    months: months.map(monthDto),
    categories: summary.categories.map((row) => ({
      category: row.category,
      modelId: row.modelId,
      modelLabel: row.modelLabel,
      params: row.params,
      selectionReason: row.selectionReason,
      fallback: row.fallback,
      mae: optionalCents(row.selectedMae === null ? null : Math.round(row.selectedMae)),
      wape: rate(row.selectedWape),
      bias: optionalCents(row.selectedBias === null ? null : Math.round(row.selectedBias)),
      trainingMonths: row.trainingMonths,
      recentRealMean: cents(row.recentRealMeanMinor),
      inflationCode: row.inflationCode,
      inflationSource: row.inflationSource,
      rateSource: row.rateSource,
      startAnnualRate: rate(row.startAnnualRate),
      fixedPatterns: row.fixedPatterns,
      variablePatterns: row.variablePatterns,
      explanation: row.explanation,
    })),
    income: {
      modelId: summary.income.modelId,
      modelLabel: summary.income.modelLabel,
      selectionReason: summary.income.selectionReason,
      mae: optionalCents(summary.income.selectedMae === null ? null : Math.round(summary.income.selectedMae)),
      recurringPatterns: summary.income.recurringPatterns,
      salaryPatterns: summary.income.salaryPatterns,
      explanation: summary.income.explanation,
    },
    oneOffs: (summary.oneOffs?.excluded ?? []).map(oneOffDto),
    largePurchases: (summary.oneOffs?.candidates ?? []).map(oneOffDto),
    assumptions: summary.assumptions,
    warnings,
  };
}

function oneOffDto(purchase: OneOffPurchase): OneOffPurchaseDto {
  return {
    transactionId: purchase.transactionId,
    day: purchase.day,
    month: purchase.month,
    description: purchase.description,
    category: purchase.category,
    amount: cents(purchase.amountMinor),
    source: purchase.source,
  };
}

interface StoredRun {
  id: string;
  currency: string;
  status: string;
  horizon: number;
  asOf: string;
  firstMonth: string;
  origin: string | null;
  referenceMonth: string | null;
  trainingFrom: string | null;
  trainingTo: string | null;
  trainingMonths: number;
  dataQuality: string;
  modelVersion: string;
  createdAt: string;
  completedAt: string | null;
  summary: unknown;
  error: string | null;
  scenarioKey: string;
  scenarioName: string;
}

interface MonthRow {
  month: string;
  step: number;
  income: string;
  fixedIncome: string;
  variableIncome: string;
  oneTimeIncome: string;
  expenses: string;
  fixedExpenses: string;
  variableExpenses: string;
  expensesWithoutInflation: string;
  inflationImpact: string;
  savings: string;
  savingsRate: number | null;
  accumulatedSavings: string;
  otherCashFlows: string;
  netCashFlow: string;
  liquidBalance: string | null;
  realLiquidBalance: string | null;
  liquidBalanceNoInflation: string | null;
  personalPriceLevel: number | null;
  personalInflation: number | null;
}

interface CategoryRow {
  month: string;
  category: string;
  fixed: string;
  variableRecurring: string;
  variableReal: string;
  variableNominal: string;
  oneTime: string;
  total: string;
  totalWithoutInflation: string;
  inflationImpact: string;
  trendImpact: string;
  annualInflationRate: number | null;
  intermittent: boolean;
}

const EMPTY_SUMMARY = (run: StoredRun): RunSummary => ({
  assumptions: [],
  warnings: run.error ? [{ code: 'RUN_FAILED', message: run.error }] : [],
  startingBalanceMinor: null,
  modeledPatterns: [],
  income: {
    modelId: null,
    modelLabel: null,
    params: {},
    selectionReason: null,
    fallback: false,
    selectedMae: null,
    recurringPatterns: [],
    salaryPatterns: [],
    explanation: '',
  },
  categories: [],
  scenario: { key: run.scenarioKey, name: run.scenarioName, base: 'BASELINE', descriptions: [] },
  personalInflation: { month: null, yearOverYear: null, official: null, coverage: 0 },
});

/** Stored rows back to engine-shaped months (exact, from decimal strings). */
export function monthsFromRows(rows: readonly MonthRow[], categoryRows: readonly CategoryRow[]): StoredMonth[] {
  const byMonth = new Map<string, StoredCategoryMonth[]>();
  for (const row of categoryRows) {
    byMonth.set(row.month, [
      ...(byMonth.get(row.month) ?? []),
      {
        category: row.category,
        fixedMinor: parseMinor(row.fixed),
        variableRecurringMinor: parseMinor(row.variableRecurring),
        variableRealMinor: parseMinor(row.variableReal),
        variableNominalMinor: parseMinor(row.variableNominal),
        oneTimeMinor: parseMinor(row.oneTime),
        intermittent: row.intermittent,
        totalMinor: parseMinor(row.total),
        totalWithoutInflationMinor: parseMinor(row.totalWithoutInflation),
        inflationImpactMinor: parseMinor(row.inflationImpact),
        trendImpactMinor: parseMinor(row.trendImpact),
        annualInflationRate: row.annualInflationRate,
      },
    ]);
  }
  return rows.map((row) => ({
    month: row.month,
    step: row.step,
    incomeMinor: parseMinor(row.income),
    fixedIncomeMinor: parseMinor(row.fixedIncome),
    variableIncomeMinor: parseMinor(row.variableIncome),
    oneTimeIncomeMinor: parseMinor(row.oneTimeIncome),
    expensesMinor: parseMinor(row.expenses),
    fixedExpensesMinor: parseMinor(row.fixedExpenses),
    variableExpensesMinor: parseMinor(row.variableExpenses),
    expensesWithoutInflationMinor: parseMinor(row.expensesWithoutInflation),
    inflationImpactMinor: parseMinor(row.inflationImpact),
    savingsMinor: parseMinor(row.savings),
    savingsRate: row.savingsRate,
    accumulatedSavingsMinor: parseMinor(row.accumulatedSavings),
    otherCashFlowsMinor: parseMinor(row.otherCashFlows),
    netCashFlowMinor: parseMinor(row.netCashFlow),
    liquidBalanceMinor: minor(row.liquidBalance),
    realLiquidBalanceMinor: minor(row.realLiquidBalance),
    liquidBalanceWithoutInflationMinor: minor(row.liquidBalanceNoInflation),
    personalPriceLevel: row.personalPriceLevel,
    personalInflation: row.personalInflation,
    categories: byMonth.get(row.month) ?? [],
  }));
}

export function storedRunDto(
  run: StoredRun,
  monthRows: readonly MonthRow[],
  categoryRows: readonly CategoryRow[],
  handle: Pick<RunHandle, 'fresh' | 'refreshError'>,
): ForecastRunDto {
  const summary = (run.summary as RunSummary | null) ?? EMPTY_SUMMARY(run);
  return runDto(
    {
      id: run.id,
      currency: run.currency,
      status: run.status,
      fresh: handle.fresh,
      refreshError: handle.refreshError,
      horizon: run.horizon,
      asOf: run.asOf,
      firstMonth: run.firstMonth,
      origin: run.origin,
      referenceMonth: run.referenceMonth,
      trainingFrom: run.trainingFrom,
      trainingTo: run.trainingTo,
      trainingMonths: run.trainingMonths,
      dataQuality: run.dataQuality,
      modelVersion: run.modelVersion,
      createdAt: run.createdAt,
      completedAt: run.completedAt,
    },
    monthsFromRows(monthRows, categoryRows),
    summary,
  );
}

function memoryRunDto(result: ScenarioForecast, name: string, key: string, base: string, summary: RunSummary): ForecastRunDto {
  return runDto(
    {
      id: null,
      currency: result.currency,
      status: 'COMPLETED',
      fresh: true,
      refreshError: null,
      horizon: result.horizon,
      asOf: result.today,
      firstMonth: result.firstMonth,
      origin: result.origin,
      referenceMonth: result.referenceMonth,
      trainingFrom: result.training.from,
      trainingTo: result.training.to,
      trainingMonths: result.training.months,
      dataQuality: result.dataQuality,
      modelVersion: result.version,
      createdAt: null,
      completedAt: null,
    },
    result.months,
    { ...summary, scenario: { key, name, base, descriptions: result.scenarioDescriptions } },
  );
}

export function comparisonDto(comparison: {
  baseline: ScenarioForecast;
  scenario: ScenarioForecast;
  definition: { key: string; name: string; base: string };
  difference: ScenarioComparison;
  baselineSummary: RunSummary;
  scenarioSummary: RunSummary;
}): ScenarioComparisonDto {
  const { baseline, scenario, definition, difference } = comparison;
  return {
    baseline: memoryRunDto(baseline, 'Baseline', 'BASELINE', 'BASELINE', comparison.baselineSummary),
    scenario: memoryRunDto(scenario, definition.name, definition.key, definition.base, comparison.scenarioSummary),
    differences: difference.months.map((month) => ({
      month: month.month,
      expenses: cents(month.expensesMinor),
      savings: cents(month.savingsMinor),
      accumulatedSavings: cents(month.accumulatedSavingsMinor),
      liquidBalance: optionalCents(month.liquidBalanceMinor),
      realLiquidBalance: optionalCents(month.realLiquidBalanceMinor),
    })),
    totalExpensesDifference: cents(difference.totalExpensesMinor),
    totalSavingsDifference: cents(difference.totalSavingsMinor),
    endBalanceDifference: optionalCents(difference.endBalanceMinor),
    endRealBalanceDifference: optionalCents(difference.endRealBalanceMinor),
  };
}

export function runListItem(run: StoredRun): ForecastRunListItemDto {
  return {
    id: run.id,
    currency: run.currency,
    scenarioKey: run.scenarioKey,
    scenarioName: run.scenarioName,
    status: run.status,
    horizon: run.horizon,
    asOf: run.asOf,
    createdAt: run.createdAt,
    error: run.error,
  };
}

export function evaluationDto(row: {
  series: string;
  modelId: string;
  label: string;
  selected: boolean;
  validationCount: number;
  mae: number | null;
  rmse: number | null;
  wape: number | null;
  bias: number | null;
  mae3: number | null;
  selectionReason: string | null;
}): ModelEvaluationDto {
  const money = (value: number | null) => (value === null ? null : cents(Math.round(value)));
  return {
    series: row.series,
    modelId: row.modelId,
    label: row.label,
    selected: row.selected,
    validationCount: row.validationCount,
    mae: money(row.mae),
    rmse: money(row.rmse),
    wape: rate(row.wape),
    bias: money(row.bias),
    mae3: money(row.mae3),
    selectionReason: row.selectionReason,
  };
}

export function settingsDto(settings: ResolvedForecastSettings): ForecastSettingsDto {
  return {
    timezone: settings.timezone,
    inflationCountry: settings.inflationCountry,
    defaultHorizon: settings.defaultHorizon,
    manualInflation: settings.manualInflation,
    startingBalances: Object.fromEntries(
      Object.entries(settings.startingBalances).map(([currency, balance]) => [
        currency,
        {
          amount: Number(balance.amount).toFixed(2),
          asOf: balance.asOf,
          ...(balance.minimum === undefined ? {} : { minimum: Number(balance.minimum).toFixed(2) }),
        },
      ]),
    ),
    simulations: settings.simulations,
    isDefault: settings.isDefault,
  };
}

export function scenarioDto(scenario: StoredScenario): ScenarioDto {
  return {
    ...scenario,
    overrides: scenario.overrides.map((override) => ({ ...override })),
  };
}
