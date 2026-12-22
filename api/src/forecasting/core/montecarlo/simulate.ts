import type { Warning } from '../aggregate/monthly';
import { addMonths, monthDiff, type MonthKey } from '../calendar';
import { fundMonth, orderGoals, type FundingState, type GoalSpec } from '../goals/goals';
import { annualRateChanges } from '../inflation/rate-changes';
import type { ResolvedPriceSeries } from '../inflation/price-series';
import type { ForecastResult, ResidualHistory } from '../projection/engine';
import { mulberry32, randomIndex } from './random';
import { quantileSorted, summarizeSample, type Quantiles } from './quantiles';

export const DEFAULT_SIMULATIONS = 10_000;
export const MAX_SIMULATIONS = 20_000;
export const DEFAULT_BLOCK_LENGTH = 3;
/** Aligned residual months needed before ranges count as calibrated. */
export const CALIBRATED_MIN_MONTHS = 12;
/** Below this, no ranges are estimated at all. */
export const INDICATIVE_MIN_MONTHS = 3;
/** Inflation deviations are capped to keep paths plausible (annual rate, fraction). */
const DEVIATION_LIMITS = { low: -0.05, high: 0.1 };

export type UncertaintyQuality = 'CALIBRATED' | 'INDICATIVE' | 'INSUFFICIENT';

export interface AlignedResiduals {
  /** Training months where every modeled series has an out-of-sample error. */
  months: MonthKey[];
  /** Income errors, or null when income has no model. */
  income: number[] | null;
  /** Expense errors by category, at reference prices. */
  categories: Record<string, number[]>;
}

/**
 * Keeps the months where every modeled series was validated, so each month
 * is one vector of simultaneous errors. Resampling whole vectors preserves
 * the correlation between categories (and with income). Series that were
 * never validated are left out and listed in `dropped`.
 */
export function alignResiduals(history: ResidualHistory): AlignedResiduals & { dropped: string[] } {
  const rows: [string, (number | null)[]][] = Object.entries(history.categories);
  const dropped = rows.filter(([, row]) => row.every((value) => value === null)).map(([category]) => category);
  const kept = rows.filter(([category]) => !dropped.includes(category));
  const income = history.income && history.income.some((value) => value !== null) ? history.income : null;
  const indexes = history.months
    .map((_, index) => index)
    .filter((index) => (income === null || income[index] !== null) && kept.every(([, row]) => row[index] !== null));
  return {
    months: indexes.map((index) => history.months[index]),
    income: income ? indexes.map((index) => income[index]!) : null,
    categories: Object.fromEntries(kept.map(([category, row]) => [category, indexes.map((index) => row[index]!)])),
    dropped: [...dropped, ...(history.income && !income ? ['income'] : [])],
  };
}

const mean = (values: readonly number[]) => (values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0);

/**
 * Subtracts each series' mean error. Point forecasts are fitted on the whole
 * history, so past spikes already raise them; adding raw validation errors
 * (which contain those spikes as unpredicted surprises) would count the same
 * spending twice. Centred errors keep the spread and drop the bias, so the
 * simulations average out at the point forecast.
 */
export function centreResiduals(aligned: AlignedResiduals): AlignedResiduals {
  const centre = (row: number[]) => {
    const average = mean(row);
    return row.map((value) => value - average);
  };
  return {
    months: aligned.months,
    income: aligned.income ? centre(aligned.income) : null,
    categories: Object.fromEntries(Object.entries(aligned.categories).map(([category, row]) => [category, centre(row)])),
  };
}

/** Net cash-flow error per aligned month: income error − Σ expense errors. */
export function netResiduals(aligned: AlignedResiduals): number[] {
  return aligned.months.map((_, index) => {
    let net = aligned.income ? aligned.income[index] : 0;
    for (const row of Object.values(aligned.categories)) net -= row[index];
    return net;
  });
}

export interface IntervalCoverage {
  /** Nominal share of observations the interval should contain. */
  nominal: number;
  /** Share it actually contained. */
  observed: number;
  count: number;
}

/**
 * Out-of-sample check of the interval method: for each month t, the interval
 * is built only from errors before t (scaled as in the simulation) and tested
 * on the error at t. Returns null with fewer than `minTests` test months.
 */
export function intervalCoverage(
  errors: readonly number[],
  options: { minTrain?: number; minTests?: number } = {},
): IntervalCoverage[] | null {
  const minTrain = options.minTrain ?? 6;
  const minTests = options.minTests ?? 6;
  if (errors.length - minTrain < minTests) return null;
  const levels = [
    { nominal: 0.8, low: 0.1, high: 0.9 },
    { nominal: 0.9, low: 0.05, high: 0.95 },
  ];
  const hits = levels.map(() => 0);
  let count = 0;
  for (let t = minTrain; t < errors.length; t += 1) {
    // Only errors before t are used, centred on their own mean as in the simulation.
    const scale = smallSampleScale(t);
    const earlier = errors.slice(0, t);
    const average = mean(earlier);
    const past = Float64Array.from(earlier, (value) => (value - average) * scale).sort();
    levels.forEach((level, i) => {
      if (errors[t] >= quantileSorted(past, level.low) && errors[t] <= quantileSorted(past, level.high)) hits[i] += 1;
    });
    count += 1;
  }
  return levels.map((level, i) => ({ nominal: level.nominal, observed: hits[i] / count, count }));
}

/**
 * Small-sample widening: resampled errors are scaled by √(1 + 1/n), the
 * factor by which a prediction's variance exceeds the sample variance when
 * the mean is also estimated from n points.
 */
export function smallSampleScale(n: number): number {
  return n > 0 ? Math.sqrt(1 + 1 / n) : 1;
}

export interface SimulationOptions {
  simulations: number;
  seed: number;
  blockLength?: number;
  /** Historical month-to-month changes in annual general inflation (fractions). */
  inflationShocks: readonly number[];
  /** Months over which an inflation surprise fades (as in the projection). */
  inflationReversionMonths?: number;
  /** Probability of falling below this balance is reported (needs a starting balance). */
  minimumBalanceMinor: number | null;
  goals?: readonly GoalSpec[];
}

export interface SimulatedMonth {
  month: MonthKey;
  income: Quantiles;
  expenses: Quantiles;
  savings: Quantiles;
  netCashFlow: Quantiles;
  accumulatedSavings: Quantiles;
  liquidBalance: Quantiles | null;
  realLiquidBalance: Quantiles | null;
  probabilityNegativeCashFlow: number;
  probabilityBelowMinimum: number | null;
}

export interface GoalSimulation {
  id: string;
  /** Share of simulations with the goal fully funded at its target month (null when it cannot be evaluated). */
  probability: number | null;
  /** Share of simulations that fund the goal at some point within the horizon. */
  probabilityWithinHorizon: number;
  /** Completion month percentiles; null when beyond the horizon in that share of paths. */
  completion: { p10: MonthKey | null; p50: MonthKey | null; p90: MonthKey | null };
  /** Allocated by the target month, percentiles (null without a target in the horizon). */
  allocatedAtTarget: { p10: number; p50: number; p90: number } | null;
  /** Mean shortfall at the target month across all simulations. */
  expectedShortfallMinor: number | null;
}

export interface SimulationResult {
  simulations: number;
  seed: number;
  blockLength: number;
  quality: UncertaintyQuality;
  /** Months of aligned out-of-sample errors that were resampled. */
  residualMonths: number;
  scale: number;
  months: SimulatedMonth[];
  risk: {
    /** Share of simulations with at least one month of negative net cash flow. */
    anyNegativeCashFlow: number | null;
    anyBelowMinimum: number | null;
    negativeAccumulatedSavingsAtEnd: number | null;
  };
  coverage: IntervalCoverage[] | null;
  goals: GoalSimulation[];
  warnings: Warning[];
  assumptions: string[];
}

/** Monthly changes in the general index's annual rate (see rate-changes.ts). */
export function inflationShocksFrom(general: ResolvedPriceSeries | null, months = 120): number[] {
  return general ? annualRateChanges(general).slice(-months) : [];
}

/**
 * Monte Carlo around the deterministic forecast.
 *
 * Each simulation path:
 *  1. starts from the forecast's starting balance;
 *  2. draws blocks of consecutive historical months (block bootstrap) and adds
 *     that month's out-of-sample errors to income and to each category's
 *     modeled real spending (whole vectors, so correlations are kept);
 *  3. draws an inflation path: a deviation from the scenario's annual rate
 *     that follows resampled historical changes and fades like the projection;
 *  4. re-prices inflation-exposed spending with that path; fixed contracts,
 *     one-time items and loan interest are not re-priced;
 *  5. computes savings, net cash flow and balance, and funds goals from the
 *     accumulated net cash flow (fundMonth: deficits draw goals down).
 * Errors are centred and added only to model-based parts, so spending already
 * in the point forecast (including past spikes) is not counted twice.
 */
export type SimulationForecast = Pick<ForecastResult, 'months' | 'residuals' | 'startingBalanceMinor'>;

export function simulate(forecast: SimulationForecast, options: SimulationOptions): SimulationResult {
  const simulations = Math.min(MAX_SIMULATIONS, Math.max(1, Math.floor(options.simulations)));
  const warnings: Warning[] = [];
  const raw = alignResiduals(forecast.residuals);
  const aligned = centreResiduals(raw);
  const n = aligned.months.length;
  const quality: UncertaintyQuality =
    n < INDICATIVE_MIN_MONTHS ? 'INSUFFICIENT' : n < CALIBRATED_MIN_MONTHS ? 'INDICATIVE' : 'CALIBRATED';
  const scale = smallSampleScale(n);
  const blockLength = Math.max(1, Math.min(options.blockLength ?? DEFAULT_BLOCK_LENGTH, n || 1));
  const coverage = intervalCoverage(netResiduals(raw));
  const goals = orderGoals(options.goals ?? []);
  const assumptions = [
    `Ranges come from ${simulations.toLocaleString('en')} simulations that resample ${n} month(s) of the models' own out-of-sample errors in blocks of ${blockLength} consecutive month(s) (circular block bootstrap), not from an assumed bell curve.`,
    'Errors are centred on zero, so simulations average out at the point forecast: past spikes already in the forecast are not added again.',
    'Spending in a category cannot fall below zero, so for small, irregular categories the simulated average can sit a little above the point forecast.',
    'Inflation paths vary around the scenario using historical month-to-month changes in official annual inflation; a surprise fades over about a year.',
    'Ranges cover the kind of variation seen in your history. They do not include events your history never showed (job loss, large purchases): use scenarios for those.',
    'Recurring payments and salary follow their schedules; their amounts are not varied, except through the inflation path for variable ones.',
    'Goals are funded from accumulated net cash flow in priority order; deficits are covered from free savings first, then taken back from goals (lowest priority first). The same money is never counted for two goals.',
  ];
  if (raw.dropped.length > 0) {
    warnings.push({
      code: 'SERIES_WITHOUT_ERRORS',
      message: `No out-of-sample errors exist for ${raw.dropped.join(', ')}; their uncertainty is not included.`,
    });
  }

  if (quality === 'INSUFFICIENT' || forecast.months.length === 0) {
    warnings.push({
      code: 'UNCERTAINTY_NOT_ESTIMATED',
      message: `Only ${n} month(s) of out-of-sample errors are available; at least ${INDICATIVE_MIN_MONTHS} are needed to estimate ranges and probabilities.`,
    });
    return {
      simulations: 0,
      seed: options.seed,
      blockLength,
      quality: 'INSUFFICIENT',
      residualMonths: n,
      scale,
      months: [],
      risk: { anyNegativeCashFlow: null, anyBelowMinimum: null, negativeAccumulatedSavingsAtEnd: null },
      coverage,
      goals: goals.map((goal) => ({
        id: goal.id,
        probability: null,
        probabilityWithinHorizon: 0,
        completion: { p10: null, p50: null, p90: null },
        allocatedAtTarget: null,
        expectedShortfallMinor: null,
      })),
      warnings,
      assumptions,
    };
  }
  if (quality === 'INDICATIVE') {
    warnings.push({
      code: 'LIMITED_UNCERTAINTY_DATA',
      message: `Ranges rest on only ${n} month(s) of out-of-sample errors (${CALIBRATED_MIN_MONTHS} recommended); treat them and the probabilities as indicative.`,
    });
  }
  const p90 = coverage?.find((row) => row.nominal === 0.9);
  if (p90 && p90.observed < 0.75) {
    warnings.push({
      code: 'INTERVALS_UNDERCOVER',
      message: `In a historical check, 90% ranges contained only ${Math.round(p90.observed * 100)}% of ${p90.count} months: actual uncertainty is likely wider.`,
    });
  } else if (!coverage) {
    warnings.push({
      code: 'COVERAGE_NOT_VALIDATED',
      message: 'Too little history to check how often past ranges contained the actual result.',
    });
  }
  if (options.inflationShocks.length === 0) {
    warnings.push({
      code: 'INFLATION_UNCERTAINTY_UNAVAILABLE',
      message: 'No official inflation history is available, so inflation follows the scenario without random variation.',
    });
  }

  const months = forecast.months;
  const horizon = months.length;
  const firstMonth = months[0].month;
  const random = mulberry32(options.seed);
  const damping = Math.exp(-1 / (options.inflationReversionMonths ?? 12));
  // Centred, so inflation varies around the scenario instead of drifting from it.
  const shockMean = mean(options.inflationShocks);
  const shocks = options.inflationShocks.map((shock) => shock - shockMean);

  // Per-category inputs, aligned with each month's category order.
  const categoryNames = months[0].categories.map((row) => row.category);
  const residualRows = categoryNames.map((category) => {
    const row = aligned.categories[category];
    return row ? Float64Array.from(row, (value) => value * scale) : null;
  });
  const incomeRow = aligned.income ? Float64Array.from(aligned.income, (value) => value * scale) : null;

  const blockStart = new Int32Array(simulations);
  const blockPosition = new Int32Array(simulations).fill(blockLength);
  const deviation = new Float64Array(simulations);
  const priceMultiplier = new Float64Array(simulations).fill(1);
  const accumulated = new Float64Array(simulations);
  const hasBalance = forecast.startingBalanceMinor !== null;
  const balance = new Float64Array(simulations).fill(forecast.startingBalanceMinor ?? 0);
  const negativeSeen = new Uint8Array(simulations);
  const belowSeen = new Uint8Array(simulations);
  const minimum = hasBalance ? options.minimumBalanceMinor : null;

  const goalTargets = goals.map((goal) => (goal.targetMonth ? monthDiff(firstMonth, goal.targetMonth) : null));
  const allocated = goals.map((goal) => new Float64Array(simulations).fill(goal.allocatedMinor));
  const freeSavings = new Float64Array(simulations);
  const funding: FundingState = { free: 0, allocated: goals.map(() => 0) };
  const completedAt = goals.map(() => new Int32Array(simulations).fill(-2));
  const atTarget = goals.map(() => new Float64Array(simulations));
  const shortfallAtTarget = goals.map(() => new Float64Array(simulations));
  const targetNominal = (goal: GoalSpec, index: number, path: number) =>
    goal.inflationAdjusted ? goal.targetMinor * (months[index].personalPriceLevel ?? 1) * priceMultiplier[path] : goal.targetMinor;
  for (let path = 0; path < simulations; path += 1) {
    goals.forEach((goal, g) => {
      if (goal.allocatedMinor >= targetNominal(goal, 0, path)) completedAt[g][path] = -1;
    });
  }

  const sampleIncome = new Float64Array(simulations);
  const sampleExpenses = new Float64Array(simulations);
  const sampleSavings = new Float64Array(simulations);
  const sampleNet = new Float64Array(simulations);
  const sampleAccumulated = new Float64Array(simulations);
  const sampleBalance = new Float64Array(simulations);
  const sampleReal = new Float64Array(simulations);
  const output: SimulatedMonth[] = [];
  const needs = goals.map(() => 0);

  for (let k = 0; k < horizon; k += 1) {
    const month = months[k];
    const level = month.personalPriceLevel;
    const categories = month.categories;
    let negatives = 0;
    let belows = 0;
    for (let path = 0; path < simulations; path += 1) {
      // Residual month: continue the current block or start a new one. Blocks
      // wrap around (circular bootstrap) so every month is drawn equally often.
      if (blockPosition[path] >= blockLength) {
        blockStart[path] = randomIndex(random, n);
        blockPosition[path] = 0;
      }
      const r = (blockStart[path] + blockPosition[path]) % n;
      blockPosition[path] += 1;

      if (shocks.length > 0) {
        const next = deviation[path] * damping + shocks[randomIndex(random, shocks.length)];
        deviation[path] = Math.min(DEVIATION_LIMITS.high, Math.max(DEVIATION_LIMITS.low, next));
        priceMultiplier[path] *= Math.pow(1 + deviation[path], 1 / 12);
      }
      const multiplier = priceMultiplier[path];

      let expenses = 0;
      for (let c = 0; c < categories.length; c += 1) {
        const row = categories[c];
        const residual = residualRows[c];
        const variable = Math.max(0, row.variableNominalMinor + (residual ? residual[r] * row.priceFactor : 0));
        const exposed = row.annualInflationRate !== null ? multiplier : 1;
        expenses += row.fixedMinor + row.oneTimeMinor + (row.variableRecurringMinor + variable) * exposed;
      }
      const variableIncome = month.incomeLoss
        ? month.variableIncomeMinor
        : Math.max(0, month.variableIncomeMinor + (incomeRow ? incomeRow[r] : 0));
      const income = month.fixedIncomeMinor + month.oneTimeIncomeMinor + variableIncome;
      const savings = income - expenses;
      const netFlow = savings + month.otherCashFlowsMinor;
      accumulated[path] += savings;
      balance[path] += netFlow;

      if (netFlow < 0) {
        negatives += 1;
        negativeSeen[path] = 1;
      }
      if (minimum !== null && balance[path] < minimum) {
        belows += 1;
        belowSeen[path] = 1;
      }

      if (goals.length > 0) {
        funding.free = freeSavings[path];
        for (let g = 0; g < goals.length; g += 1) {
          needs[g] = targetNominal(goals[g], k, path) - allocated[g][path];
          funding.allocated[g] = allocated[g][path];
        }
        fundMonth(funding, netFlow, needs, goals);
        freeSavings[path] = funding.free;
        for (let g = 0; g < goals.length; g += 1) {
          allocated[g][path] = funding.allocated[g];
          const target = targetNominal(goals[g], k, path);
          if (completedAt[g][path] === -2 && allocated[g][path] >= target - 0.5) completedAt[g][path] = k;
          if (goalTargets[g] === k) {
            atTarget[g][path] = allocated[g][path];
            shortfallAtTarget[g][path] = Math.max(0, target - allocated[g][path]);
          }
        }
      }

      sampleIncome[path] = income;
      sampleExpenses[path] = expenses;
      sampleSavings[path] = savings;
      sampleNet[path] = netFlow;
      sampleAccumulated[path] = accumulated[path];
      sampleBalance[path] = balance[path];
      sampleReal[path] = level ? balance[path] / (level * multiplier) : 0;
    }

    output.push({
      month: month.month,
      income: summarizeSample(sampleIncome),
      expenses: summarizeSample(sampleExpenses),
      savings: summarizeSample(sampleSavings),
      netCashFlow: summarizeSample(sampleNet),
      accumulatedSavings: summarizeSample(sampleAccumulated),
      liquidBalance: hasBalance ? summarizeSample(sampleBalance) : null,
      realLiquidBalance: hasBalance && level ? summarizeSample(sampleReal) : null,
      probabilityNegativeCashFlow: negatives / simulations,
      probabilityBelowMinimum: minimum !== null ? belows / simulations : null,
    });
  }

  let negativeAtEnd = 0;
  let anyNegative = 0;
  let anyBelow = 0;
  for (let path = 0; path < simulations; path += 1) {
    if (accumulated[path] < 0) negativeAtEnd += 1;
    anyNegative += negativeSeen[path];
    anyBelow += belowSeen[path];
  }

  const goalResults: GoalSimulation[] = goals.map((goal, g) => {
    const target = goalTargets[g];
    const evaluable = target === null || (target >= 0 && target < horizon);
    const completions = Float64Array.from(completedAt[g], (value) => (value === -2 ? Number.POSITIVE_INFINITY : Math.max(0, value))).sort();
    const completionMonth = (p: number) => {
      const value = completions[Math.min(simulations - 1, Math.ceil(p * simulations) - 1)];
      return Number.isFinite(value) ? addMonths(firstMonth, value) : null;
    };
    let within = 0;
    let onTime = 0;
    for (let path = 0; path < simulations; path += 1) {
      if (completedAt[g][path] !== -2) within += 1;
      // Achieved: fully funded at the target month (money taken back for deficits does not count).
      if (target !== null && target >= 0 && target < horizon && shortfallAtTarget[g][path] <= 0.5) onTime += 1;
    }
    const inHorizon = target !== null && target >= 0 && target < horizon;
    let shortfallSum = 0;
    if (inHorizon) for (let path = 0; path < simulations; path += 1) shortfallSum += shortfallAtTarget[g][path];
    const allocatedSorted = inHorizon ? Float64Array.from(atTarget[g]).sort() : null;
    return {
      id: goal.id,
      probability: !evaluable ? null : target === null ? within / simulations : onTime / simulations,
      probabilityWithinHorizon: within / simulations,
      completion: { p10: completionMonth(0.1), p50: completionMonth(0.5), p90: completionMonth(0.9) },
      allocatedAtTarget: allocatedSorted
        ? {
            p10: quantileSorted(allocatedSorted, 0.1),
            p50: quantileSorted(allocatedSorted, 0.5),
            p90: quantileSorted(allocatedSorted, 0.9),
          }
        : null,
      expectedShortfallMinor: inHorizon ? shortfallSum / simulations : null,
    };
  });

  return {
    simulations,
    seed: options.seed,
    blockLength,
    quality,
    residualMonths: n,
    scale,
    months: output,
    risk: {
      anyNegativeCashFlow: anyNegative / simulations,
      anyBelowMinimum: minimum !== null ? anyBelow / simulations : null,
      negativeAccumulatedSavingsAtEnd: negativeAtEnd / simulations,
    },
    coverage,
    goals: goalResults,
    warnings,
    assumptions,
  };
}
