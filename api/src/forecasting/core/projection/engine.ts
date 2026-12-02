import type { DataQuality, MonthlyDataset, Warning } from '../aggregate/monthly';
import { dataQualityFor } from '../aggregate/monthly';
import { selectModel, type ModelEvaluation } from '../backtest/backtest';
import {
  addMonths,
  firstDayOf,
  lastDayOf,
  monthDiff,
  monthOfDay,
  monthRange,
  type DayKey,
  type MonthKey,
} from '../calendar';
import type { ResolvedPriceSeries } from '../inflation/price-series';
import { chooseReferenceMonth } from '../inflation/real';
import type { Minor } from '../money';
import type { NormalizedTransaction } from '../normalize/types';
import { amountIn, paymentDays } from '../recurring/schedule';
import type { RecurringPattern } from '../recurring/types';
import {
  DEFAULT_PROJECTION_CONFIG,
  projectPrices,
  recentAnnualRate,
  type InflationScenario,
  type PriceProjection,
  type ProjectionConfig,
  type RateSource,
} from './inflation';

export const ENGINE_VERSION = 'forecast-engine/1.0.0';
export const ALLOWED_HORIZONS = [1, 3, 6, 12, 24, 36, 60] as const;

/** Category key for expenses outside consumer prices (loan interest). */
export const NON_CONSUMPTION_CATEGORY = 'LOAN INTEREST';

/** A one-time future cash flow (planned purchase, bonus, emergency, …). */
export interface OneTimeItem {
  month: MonthKey;
  /** EXPENSE counts in expenses, INCOME in income, OTHER only in liquidity. */
  kind: 'EXPENSE' | 'INCOME' | 'OTHER';
  /** Positive amount in minor units; OTHER uses `direction`. */
  amountMinor: Minor;
  direction: 'INFLOW' | 'OUTFLOW';
  /** Expense category for EXPENSE items. */
  category: string | null;
  label: string;
}

/** Scenario adjustments applied on top of the statistical forecast. */
export interface EngineAdjustments {
  /** Multiplier on a category's residual (non-recurring) spending in a month. */
  categoryFactor?: (category: string, month: MonthKey) => number;
  oneTime?: readonly OneTimeItem[];
  /** True for months without salary or other variable income. */
  incomeLoss?: (month: MonthKey) => boolean;
  /** Recurring salary in a month, given its base amount (minor units). */
  salary?: (month: MonthKey, baseMinor: number) => number;
}

export interface EngineInput {
  currency: string;
  today: DayKey;
  horizon: number;
  dataset: MonthlyDataset;
  /** Normalized transactions (any currency; filtered here). */
  transactions: readonly NormalizedTransaction[];
  /** Merged recurring patterns (detected + user decisions). */
  patterns: readonly RecurringPattern[];
  seriesByCategory: ReadonlyMap<string, ResolvedPriceSeries>;
  general: ResolvedPriceSeries | null;
  /** Personal basket weights (from personal inflation). */
  basketWeights: readonly { category: string; weight: number }[];
  scenario: InflationScenario;
  projectionConfig?: ProjectionConfig;
  /** Balance read on a day; history after that day rolls it forward. */
  startingBalance: { amountMinor: Minor; asOf: DayKey } | null;
  /** Annual growth applied to recurring salary (default 0: no automatic raise). */
  salaryGrowthAnnual?: number;
  adjustments?: EngineAdjustments;
}

export interface CategoryMonthForecast {
  category: string;
  /** Fixed recurring payments: contractual amounts, never inflated. */
  fixedMinor: Minor;
  /** Variable recurring payments, re-priced with category inflation. */
  variableRecurringMinor: Minor;
  /** Model forecast at reference prices (real). */
  variableRealMinor: Minor;
  /** Model forecast at projected prices. */
  variableNominalMinor: Minor;
  /** Scenario one-time expenses (nominal, not inflated). */
  oneTimeMinor: Minor;
  /** True when the variable part comes from an intermittent-spending model. */
  intermittent: boolean;
  totalMinor: Minor;
  /** Same real forecast with prices frozen at the last observation. */
  totalWithoutInflationMinor: Minor;
  /** totalMinor − totalWithoutInflationMinor. */
  inflationImpactMinor: Minor;
  /** Variable forecast vs the recent real average, at projected prices. */
  trendImpactMinor: Minor;
  /** Assumed annual category inflation this month (null when none applies). */
  annualInflationRate: number | null;
  /** Projected price relative to the reference month (1 when no index applies). */
  priceFactor: number;
}

export interface MonthForecast {
  month: MonthKey;
  /** Months after the last complete history month. */
  step: number;
  incomeMinor: Minor;
  fixedIncomeMinor: Minor;
  variableIncomeMinor: Minor;
  oneTimeIncomeMinor: Minor;
  /** True when a scenario removes salary and other variable income this month. */
  incomeLoss: boolean;
  expensesMinor: Minor;
  fixedExpensesMinor: Minor;
  variableExpensesMinor: Minor;
  expensesWithoutInflationMinor: Minor;
  inflationImpactMinor: Minor;
  savingsMinor: Minor;
  savingsRate: number | null;
  accumulatedSavingsMinor: Minor;
  /** Loan principal, investments and other recurring transfers. */
  otherCashFlowsMinor: Minor;
  netCashFlowMinor: Minor;
  liquidBalanceMinor: Minor | null;
  /** Balance in today's money: nominal ÷ (personal price level vs today). */
  realLiquidBalanceMinor: Minor | null;
  liquidBalanceWithoutInflationMinor: Minor | null;
  /** Personal price level relative to the current month. */
  personalPriceLevel: number | null;
  /** Year-over-year personal inflation implied by the projection. */
  personalInflation: number | null;
  categories: CategoryMonthForecast[];
}

export interface CategoryModelSummary {
  category: string;
  /** Model on the residual (non-recurring) real series; null if none needed. */
  modelId: string | null;
  modelLabel: string | null;
  params: Record<string, number>;
  selectionReason: string | null;
  fallback: boolean;
  evaluations: ModelEvaluation[];
  selectedMae: number | null;
  selectedWape: number | null;
  selectedBias: number | null;
  trainingMonths: number;
  /** Mean of the residual real series over the last 12 training months. */
  recentRealMeanMinor: Minor;
  inflationCode: string | null;
  inflationSource: string;
  rateSource: RateSource;
  startAnnualRate: number | null;
  fixedPatterns: string[];
  variablePatterns: string[];
  explanation: string;
}

export interface IncomeModelSummary {
  modelId: string | null;
  modelLabel: string | null;
  params: Record<string, number>;
  selectionReason: string | null;
  fallback: boolean;
  evaluations: ModelEvaluation[];
  selectedMae: number | null;
  recurringPatterns: string[];
  salaryPatterns: string[];
  explanation: string;
}

/**
 * Out-of-sample one-month-ahead errors (actual − predicted) of the selected
 * models, by training month. Expense errors are at reference prices. Null
 * where a month was not validated; series without a model have no entry.
 */
export interface ResidualHistory {
  months: MonthKey[];
  income: (number | null)[] | null;
  categories: Record<string, (number | null)[]>;
}

export interface ForecastResult {
  version: string;
  currency: string;
  today: DayKey;
  /** Last complete month used for training. */
  origin: MonthKey | null;
  firstMonth: MonthKey;
  horizon: number;
  referenceMonth: MonthKey | null;
  scenario: InflationScenario;
  training: { from: MonthKey | null; to: MonthKey | null; months: number };
  dataQuality: DataQuality;
  startingBalanceMinor: Minor | null;
  months: MonthForecast[];
  categories: CategoryModelSummary[];
  income: IncomeModelSummary;
  modeledPatterns: string[];
  residuals: ResidualHistory;
  assumptions: string[];
  warnings: Warning[];
}

function residualRow(length: number, residuals: readonly { index: number; error: number }[]): (number | null)[] {
  const row: (number | null)[] = Array.from({ length }, () => null);
  for (const { index, error } of residuals) row[index] = error;
  return row;
}

type Matrix = Map<string, Map<MonthKey, number>>;

function add(matrix: Matrix, key: string, month: MonthKey, value: number): void {
  const row = matrix.get(key) ?? new Map<MonthKey, number>();
  row.set(month, (row.get(month) ?? 0) + value);
  matrix.set(key, row);
}

/** The newest run of consecutive COMPLETE months. */
export function trainingWindow(dataset: MonthlyDataset): MonthKey[] {
  const complete = new Set(dataset.completeMonths);
  const months = [...dataset.completeMonths].sort();
  if (months.length === 0) return [];
  const run: MonthKey[] = [months[months.length - 1]];
  while (complete.has(addMonths(run[0], -1))) run.unshift(addMonths(run[0], -1));
  return run;
}

const money = (minor: number) => (minor / 10_000).toFixed(2);
const percent = (rate: number) => `${(rate * 100).toFixed(1)}%`;

/**
 * Builds a deterministic monthly forecast for one currency.
 *
 * Components per category and month are mutually exclusive:
 *   fixed recurring (contract amounts, not inflated)
 *   + variable recurring (recent amount × future category inflation)
 *   + residual variable spending (model on real history × projected prices)
 * Past payments of modeled recurring patterns are removed from the residual
 * history, so nothing is counted twice; inflation is applied once, to real
 * (deflated) forecasts only.
 */
export function buildForecast(input: EngineInput): ForecastResult {
  const currency = input.currency.toUpperCase();
  const config = input.projectionConfig ?? DEFAULT_PROJECTION_CONFIG;
  const warnings: Warning[] = [...input.dataset.warnings];
  const currentMonth = monthOfDay(input.today);
  const firstMonth = addMonths(currentMonth, 1);
  const forecastMonths = monthRange(firstMonth, addMonths(firstMonth, input.horizon - 1));
  const endMonth = forecastMonths[forecastMonths.length - 1];

  const window = trainingWindow(input.dataset);
  const origin = window[window.length - 1] ?? null;
  if (window.length < input.dataset.completeMonths.length) {
    warnings.push({
      code: 'TRAINING_WINDOW_SHORTENED',
      message: `Models use the latest ${window.length} consecutive complete months; ${input.dataset.completeMonths.length - window.length} older complete month(s) before a gap are left out.`,
    });
  }

  const patterns = input.patterns.filter((pattern) => pattern.currency === currency);
  const modeled = patterns.filter((pattern) => pattern.modeled);
  const modeledIds = new Set(modeled.flatMap((pattern) => pattern.transactionIds));

  // Residual history: consumption and income not explained by modeled patterns.
  const windowSet = new Set(window);
  const residualExpenses: Matrix = new Map();
  const residualIncome = new Map<MonthKey, number>();
  for (const row of input.transactions) {
    if (row.currency !== currency || row.duplicateOf || !windowSet.has(row.month) || modeledIds.has(row.id)) continue;
    if (row.flowClass === 'CONSUMPTION') add(residualExpenses, row.category, row.month, -row.signedMinor);
    else if (row.flowClass === 'NON_CONSUMPTION_EXPENSE') add(residualExpenses, NON_CONSUMPTION_CATEGORY, row.month, -row.signedMinor);
    else if (row.flowClass === 'INCOME') residualIncome.set(row.month, (residualIncome.get(row.month) ?? 0) + row.signedMinor);
  }

  const adjustments = input.adjustments ?? {};
  const categories = new Set<string>(residualExpenses.keys());
  for (const item of adjustments.oneTime ?? []) {
    if (item.kind === 'EXPENSE' && item.category) categories.add(item.category);
  }
  for (const pattern of modeled) {
    if (pattern.direction === 'OUTFLOW' && (pattern.flowClass === 'CONSUMPTION' || pattern.flowClass === 'NON_CONSUMPTION_EXPENSE')) {
      categories.add(pattern.flowClass === 'CONSUMPTION' ? pattern.category : NON_CONSUMPTION_CATEGORY);
    }
  }

  // Price projections.
  const priced = [...input.seriesByCategory.values()].filter(
    (series) => series.source !== 'EXCLUDED' && series.source !== 'UNAVAILABLE',
  );
  const referenceMonth = chooseReferenceMonth(priced, currentMonth) ?? origin;
  const generalStart = input.general ? recentAnnualRate(input.general) : null;
  const projections = new Map<string, PriceProjection | null>();
  const projectionFor = (category: string): PriceProjection | null => {
    if (!referenceMonth || category === NON_CONSUMPTION_CATEGORY) return null;
    if (!projections.has(category)) {
      // Categories without their own mapping follow the general index.
      const series = input.seriesByCategory.get(category) ?? input.general;
      const projection = series
        ? projectPrices(series, input.scenario, referenceMonth, endMonth, { config, fallbackStartRate: generalStart })
        : null;
      projections.set(category, projection && projection.rateSource !== 'NONE' ? projection : null);
    }
    return projections.get(category) ?? null;
  };

  // History → real terms at reference prices (same series as the projection).
  const realValue = (category: string, month: MonthKey, nominal: number): number => {
    const projection = projectionFor(category);
    if (!projection || projection.referencePrice === null) return nominal;
    const price = projection.priceAt(month);
    return price ? (nominal * projection.referencePrice) / price : nominal;
  };

  const gap = origin ? monthDiff(origin, firstMonth) - 1 : 0;
  if (origin && gap > 0) {
    warnings.push({
      code: 'FORECAST_GAP',
      message: `The latest complete month is ${origin}; the ${gap} month(s) up to now are not in the history, so forecasts start ${gap + 1} months after the training data.`,
    });
  }
  const steps = forecastMonths.map((month) => (origin ? monthDiff(origin, month) : 0));
  const maxStep = Math.max(...steps, 1);

  const summaries: CategoryModelSummary[] = [];
  const variableReal = new Map<string, number[]>();
  const residuals: ResidualHistory = { months: window, income: null, categories: {} };
  for (const category of [...categories].sort()) {
    const row = residualExpenses.get(category);
    const values = window.map((month) => realValue(category, month, row?.get(month) ?? 0));
    const fixedPatterns = modeled.filter((p) => p.direction === 'OUTFLOW' && p.amountType === 'FIXED' && categoryOf(p) === category);
    const variablePatterns = modeled.filter((p) => p.direction === 'OUTFLOW' && p.amountType === 'VARIABLE' && categoryOf(p) === category);
    const projection = projectionFor(category);
    const series = input.seriesByCategory.get(category);
    const recent = values.slice(-12);
    const recentMean = recent.length ? recent.reduce((sum, value) => sum + value, 0) / recent.length : 0;

    let summary: CategoryModelSummary = {
      category,
      modelId: null,
      modelLabel: null,
      params: {},
      selectionReason: null,
      fallback: false,
      evaluations: [],
      selectedMae: null,
      selectedWape: null,
      selectedBias: null,
      trainingMonths: values.length,
      recentRealMeanMinor: Math.round(recentMean),
      inflationCode: projection?.usedCode ?? null,
      inflationSource: category === NON_CONSUMPTION_CATEGORY ? 'EXCLUDED' : series?.source ?? (input.general ? 'GENERAL' : 'UNAVAILABLE'),
      rateSource: projection?.rateSource ?? 'NONE',
      startAnnualRate: projection?.startRate ?? null,
      fixedPatterns: fixedPatterns.map((p) => p.key),
      variablePatterns: variablePatterns.map((p) => p.key),
      explanation: '',
    };

    if (values.some((value) => value !== 0)) {
      const selection = selectModel(values, maxStep, { clampAtZero: true });
      variableReal.set(category, steps.map((step) => selection.forecast[Math.max(step, 1) - 1] ?? 0));
      residuals.categories[category] = residualRow(values.length, selection.residuals);
      summary = {
        ...summary,
        modelId: selection.model.id,
        modelLabel: selection.model.label,
        params: selection.params,
        selectionReason: selection.reason,
        fallback: selection.fallback,
        evaluations: selection.evaluations,
        selectedMae: selection.selected.validation?.mae ?? null,
        selectedWape: selection.selected.validation?.wape ?? null,
        selectedBias: selection.selected.validation?.bias ?? null,
      };
    } else {
      variableReal.set(category, steps.map(() => 0));
    }
    summaries.push(summary);
  }

  // Income: recurring patterns are scheduled; the rest is modeled (nominal:
  // income is never assumed to follow inflation).
  const incomeValues = window.map((month) => residualIncome.get(month) ?? 0);
  let incomeForecast = steps.map(() => 0);
  let incomeSummary: IncomeModelSummary = {
    modelId: null,
    modelLabel: null,
    params: {},
    selectionReason: null,
    fallback: false,
    evaluations: [],
    selectedMae: null,
    recurringPatterns: modeled.filter((p) => p.direction === 'INFLOW' && p.flowClass === 'INCOME').map((p) => p.key),
    salaryPatterns: modeled.filter((p) => p.direction === 'INFLOW' && p.salaryLike).map((p) => p.key),
    explanation: '',
  };
  if (incomeValues.some((value) => value !== 0)) {
    const selection = selectModel(incomeValues, maxStep, { clampAtZero: true });
    incomeForecast = steps.map((step) => selection.forecast[Math.max(step, 1) - 1] ?? 0);
    residuals.income = residualRow(incomeValues.length, selection.residuals);
    incomeSummary = {
      ...incomeSummary,
      modelId: selection.model.id,
      modelLabel: selection.model.label,
      params: selection.params,
      selectionReason: selection.reason,
      fallback: selection.fallback,
      evaluations: selection.evaluations,
      selectedMae: selection.selected.validation?.mae ?? null,
    };
  }

  // Starting liquidity: the stated balance rolled forward with actual cash flows.
  let startingBalance: number | null = null;
  if (input.startingBalance) {
    startingBalance = input.startingBalance.amountMinor;
    for (const row of input.transactions) {
      if (row.currency !== currency || row.duplicateOf || row.kind === 'CARD_REPAYMENT') continue;
      if (row.day > input.startingBalance.asOf && row.day <= input.today) startingBalance += row.signedMinor;
    }
  } else {
    warnings.push({
      code: 'MISSING_BALANCE',
      message: `No ${currency} balance is set, so the liquid balance cannot be projected; savings are shown from zero.`,
    });
  }

  // Personal price level, for purchasing power.
  const basket = input.basketWeights.filter((weight) => weight.weight > 0);
  const personalLevel = (month: MonthKey): number | null => {
    if (basket.length === 0) return null;
    let level = 0;
    for (const { category, weight } of basket) {
      const projection = projectionFor(category);
      const price = projection?.priceAt(month);
      if (!projection || !price || !projection.referencePrice) return null;
      level += (weight * price) / projection.referencePrice;
    }
    return level;
  };
  const levelNow = personalLevel(currentMonth);

  const growth = input.salaryGrowthAnnual ?? 0;
  let accumulated = 0;
  let balance = startingBalance;
  let balanceFrozen = startingBalance;
  const months: MonthForecast[] = forecastMonths.map((month, index) => {
    const from = firstDayOf(month);
    const to = lastDayOf(month);
    const categoriesOut: CategoryMonthForecast[] = [];
    let fixedIncome = 0;
    let otherFlows = 0;
    let taxes = 0;

    const recurringBy = new Map<string, { fixed: number; variable: number; variableFrozen: number }>();
    for (const pattern of modeled) {
      const count = paymentDays(pattern, from, to).length;
      if (count === 0) continue;
      const amount = count * amountIn(pattern, month);
      if (pattern.direction === 'INFLOW' && pattern.flowClass === 'INCOME') {
        if (pattern.salaryLike) {
          if (adjustments.incomeLoss?.(month)) continue;
          const raise = growth !== 0 ? Math.pow(1 + growth, (index + 1) / 12) : 1;
          const base = amount * raise;
          fixedIncome += adjustments.salary ? adjustments.salary(month, base) : base;
        } else {
          fixedIncome += amount;
        }
      } else if (pattern.flowClass === 'INCOME') {
        taxes += amount; // recurring tax payments reduce disposable income
      } else if (pattern.flowClass === 'CONSUMPTION' || pattern.flowClass === 'NON_CONSUMPTION_EXPENSE') {
        const category = categoryOf(pattern);
        const entry = recurringBy.get(category) ?? { fixed: 0, variable: 0, variableFrozen: 0 };
        if (pattern.amountType === 'FIXED' || pattern.flowClass === 'NON_CONSUMPTION_EXPENSE') {
          entry.fixed += amount;
        } else {
          const projection = projectionFor(category);
          const factor = projection?.frozenPrice ? (projection.priceAt(month) ?? projection.frozenPrice) / projection.frozenPrice : 1;
          entry.variable += amount * factor;
          entry.variableFrozen += amount;
        }
        recurringBy.set(category, entry);
      } else {
        otherFlows += pattern.direction === 'INFLOW' ? amount : -amount;
      }
    }

    let expenses = 0;
    let fixedExpenses = 0;
    let expensesFrozen = 0;
    for (const summary of summaries) {
      const category = summary.category;
      const projection = projectionFor(category);
      const real = variableReal.get(category)![index] * (adjustments.categoryFactor?.(category, month) ?? 1);
      const price = projection?.priceAt(month);
      const nominal = projection && price && projection.referencePrice ? (real * price) / projection.referencePrice : real;
      const frozen =
        projection && projection.frozenPrice && projection.referencePrice
          ? (real * projection.frozenPrice) / projection.referencePrice
          : real;
      const trend =
        projection && price && projection.referencePrice
          ? ((real - summary.recentRealMeanMinor) * price) / projection.referencePrice
          : real - summary.recentRealMeanMinor;
      const recurring = recurringBy.get(category) ?? { fixed: 0, variable: 0, variableFrozen: 0 };

      const fixedMinor = Math.round(recurring.fixed);
      const variableRecurringMinor = Math.round(recurring.variable);
      const variableNominalMinor = Math.round(nominal);
      const oneTimeMinor = (adjustments.oneTime ?? [])
        .filter((item) => item.kind === 'EXPENSE' && item.month === month && item.category === category)
        .reduce((sum, item) => sum + item.amountMinor, 0);
      const totalMinor = fixedMinor + variableRecurringMinor + variableNominalMinor + oneTimeMinor;
      const totalWithoutInflationMinor =
        fixedMinor + Math.round(recurring.variableFrozen) + Math.round(frozen) + oneTimeMinor;
      categoriesOut.push({
        category,
        fixedMinor,
        variableRecurringMinor,
        variableRealMinor: Math.round(real),
        variableNominalMinor,
        oneTimeMinor,
        intermittent: summary.modelId === 'intermittent' || summary.modelId === 'croston_sba',
        totalMinor,
        totalWithoutInflationMinor,
        inflationImpactMinor: totalMinor - totalWithoutInflationMinor,
        trendImpactMinor: Math.round(trend),
        annualInflationRate: projection?.annualRateAt(month) ?? null,
        priceFactor: projection && price && projection.referencePrice ? price / projection.referencePrice : 1,
      });
      expenses += totalMinor;
      fixedExpenses += fixedMinor;
      expensesFrozen += totalWithoutInflationMinor;
    }

    const fixedIncomeMinor = Math.round(fixedIncome - taxes);
    const incomeLoss = adjustments.incomeLoss?.(month) ?? false;
    const variableIncomeMinor = incomeLoss ? 0 : Math.round(incomeForecast[index]);
    let oneTimeIncomeMinor = 0;
    for (const item of adjustments.oneTime ?? []) {
      if (item.month !== month) continue;
      if (item.kind === 'INCOME') oneTimeIncomeMinor += item.amountMinor;
      else if (item.kind === 'OTHER') otherFlows += item.direction === 'INFLOW' ? item.amountMinor : -item.amountMinor;
    }
    const income = fixedIncomeMinor + variableIncomeMinor + oneTimeIncomeMinor;
    const savings = income - expenses;
    accumulated += savings;
    const otherCashFlowsMinor = Math.round(otherFlows);
    const net = savings + otherCashFlowsMinor;
    const netFrozen = income - expensesFrozen + otherCashFlowsMinor;
    if (balance !== null) balance += net;
    if (balanceFrozen !== null) balanceFrozen += netFrozen;

    const level = personalLevel(month);
    const relative = level !== null && levelNow ? level / levelNow : null;
    const yearAgo = personalLevel(addMonths(month, -12));
    return {
      month,
      step: steps[index],
      incomeMinor: income,
      fixedIncomeMinor,
      variableIncomeMinor,
      oneTimeIncomeMinor,
      incomeLoss,
      expensesMinor: expenses,
      fixedExpensesMinor: fixedExpenses,
      variableExpensesMinor: expenses - fixedExpenses,
      expensesWithoutInflationMinor: expensesFrozen,
      inflationImpactMinor: expenses - expensesFrozen,
      savingsMinor: savings,
      savingsRate: income > 0 ? savings / income : null,
      accumulatedSavingsMinor: accumulated,
      otherCashFlowsMinor,
      netCashFlowMinor: net,
      liquidBalanceMinor: balance,
      realLiquidBalanceMinor: balance !== null && relative ? Math.round(balance / relative) : null,
      liquidBalanceWithoutInflationMinor: balanceFrozen,
      personalPriceLevel: relative,
      personalInflation: level !== null && yearAgo ? level / yearAgo - 1 : null,
      categories: categoriesOut,
    };
  });

  // Explanations derived from the computed numbers.
  const first = months[0];
  for (const summary of summaries) {
    const month = first?.categories.find((row) => row.category === summary.category);
    summary.explanation = month ? explainCategory(summary, month, first.month, currency, input.scenario) : '';
  }
  incomeSummary.explanation = first ? explainIncome(incomeSummary, first, currency) : '';

  if (input.horizon > 12) {
    warnings.push({
      code: input.horizon > 24 ? 'HIGH_UNCERTAINTY_HORIZON' : 'LONG_HORIZON',
      message:
        input.horizon > 24
          ? `Forecasts beyond 24 months are highly uncertain: spending habits, income and prices can change in ways past data cannot show.`
          : `Forecasts beyond 12 months carry growing uncertainty.`,
    });
  }
  if (window.length < 6) {
    warnings.push({
      code: 'LIMITED_HISTORY',
      message: `Only ${window.length} consecutive complete month(s) are available; forecasts rely on simple averages and may be unreliable.`,
    });
  }

  return {
    version: ENGINE_VERSION,
    currency,
    today: input.today,
    origin,
    firstMonth,
    horizon: input.horizon,
    referenceMonth,
    scenario: input.scenario,
    training: { from: window[0] ?? null, to: origin, months: window.length },
    dataQuality: dataQualityFor(window.length),
    startingBalanceMinor: startingBalance,
    months,
    categories: summaries,
    income: incomeSummary,
    modeledPatterns: modeled.map((pattern) => pattern.key),
    residuals,
    assumptions: assumptionsFor(input.scenario, config, referenceMonth, growth),
    warnings,
  };
}

function categoryOf(pattern: RecurringPattern): string {
  return pattern.flowClass === 'NON_CONSUMPTION_EXPENSE' ? NON_CONSUMPTION_CATEGORY : pattern.category;
}

function explainCategory(
  summary: CategoryModelSummary,
  month: CategoryMonthForecast,
  monthKey: MonthKey,
  currency: string,
  scenario: InflationScenario,
): string {
  const parts = [`${summary.category} is predicted to cost ${money(month.totalMinor)} ${currency} in ${monthKey}.`];
  if (month.fixedMinor > 0) {
    parts.push(`Fixed recurring payments contribute ${money(month.fixedMinor)} ${currency} at their contract amounts.`);
  }
  if (month.variableRecurringMinor > 0) {
    parts.push(`Variable recurring payments contribute ${money(month.variableRecurringMinor)} ${currency}.`);
  }
  if (summary.modelId) {
    const accuracy =
      summary.selectedMae !== null
        ? ` (average error ${money(summary.selectedMae)} ${currency} in rolling validation)`
        : ' (too little history to validate)';
    parts.push(
      `Other spending of ${money(month.variableNominalMinor)} ${currency} comes from a ${summary.modelLabel} fitted to ${summary.trainingMonths} complete month(s) of inflation-adjusted history${accuracy}.`,
    );
  }
  if (month.inflationImpactMinor !== 0 && month.annualInflationRate !== null) {
    parts.push(
      `The ${scenario.name.toLowerCase()} inflation assumption (${percent(month.annualInflationRate)} a year for ${summary.inflationCode ?? 'general prices'}) adds ${money(month.inflationImpactMinor)} ${currency}.`,
    );
  } else if (summary.inflationSource === 'EXCLUDED' || summary.inflationSource === 'UNAVAILABLE') {
    parts.push('No inflation is applied to this category.');
  }
  return parts.join(' ');
}

function explainIncome(summary: IncomeModelSummary, month: MonthForecast, currency: string): string {
  const parts = [`Income is predicted to be ${money(month.incomeMinor)} ${currency} in ${month.month}.`];
  if (month.fixedIncomeMinor !== 0) {
    parts.push(
      `${money(month.fixedIncomeMinor)} ${currency} comes from ${summary.recurringPatterns.length} recurring income source(s)${summary.salaryPatterns.length ? ', including salary' : ''}, at their latest amounts.`,
    );
  }
  if (summary.modelId) {
    parts.push(`${money(month.variableIncomeMinor)} ${currency} of other income comes from a ${summary.modelLabel} of past irregular income.`);
  }
  parts.push('Income is not assumed to rise with inflation.');
  return parts.join(' ');
}

function assumptionsFor(
  scenario: InflationScenario,
  config: ProjectionConfig,
  referenceMonth: MonthKey | null,
  growth: number,
): string[] {
  const list = [
    `Spending history is restated at ${referenceMonth ?? 'current'} prices before models are fitted, then re-priced with projected category inflation.`,
    `Projected inflation is a scenario assumption (${scenario.name.toLowerCase()}), not an official forecast: recent official inflation reverting towards ${percent(config.longTermRate)} a year${scenario.shift ? `, shifted by ${scenario.shift > 0 ? '+' : ''}${(scenario.shift * 100).toFixed(1)} points` : ''}.`,
    'Fixed recurring payments keep their contract amounts unless a change is scheduled.',
    growth ? `Recurring salary grows ${percent(growth)} a year.` : 'Salary stays at its latest amount; it is not raised with inflation.',
    'The forecast starts next month; the rest of the current month is not projected.',
    'Model choice uses one-month-ahead rolling validation on past data, at today’s inflation data (retrospective, not real-time vintages).',
  ];
  return list;
}

