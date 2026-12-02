import { aggregateMonthly } from '../aggregate/monthly';
import { addMonths, monthRange } from '../calendar';
import { PriceIndexStore, resolveCategorySeries, type PriceObservation } from '../inflation/price-series';
import { annualRateChanges } from '../inflation/rate-changes';
import { annualToMonthly } from '../inflation/rates';
import { normalizeTransactions } from '../normalize/normalize';
import { buildForecast, type CategoryMonthForecast, type MonthForecast } from '../projection/engine';
import { mergePatterns } from '../recurring/schedule';
import { detectRecurring } from '../recurring/detect';
import { statementBounds, tx } from '../testing/fixtures';
import type { GoalSpec } from '../goals/goals';
import { mulberry32, seedFromHex } from './random';
import { quantileSorted, summarizeSample } from './quantiles';
import {
  alignResiduals,
  intervalCoverage,
  netResiduals,
  simulate,
  smallSampleScale,
  type SimulationForecast,
} from './simulate';

function category(overrides: Partial<CategoryMonthForecast> = {}): CategoryMonthForecast {
  return {
    category: 'GROCERIES',
    fixedMinor: 0,
    variableRecurringMinor: 0,
    variableRealMinor: 400_0000,
    variableNominalMinor: 400_0000,
    oneTimeMinor: 0,
    intermittent: false,
    totalMinor: 400_0000,
    totalWithoutInflationMinor: 400_0000,
    inflationImpactMinor: 0,
    trendImpactMinor: 0,
    annualInflationRate: 0.02,
    priceFactor: 1,
    ...overrides,
  };
}

function month(index: number, overrides: Partial<MonthForecast> = {}): MonthForecast {
  return {
    month: addMonths('2027-01', index),
    step: index + 1,
    incomeMinor: 2000_0000,
    fixedIncomeMinor: 1500_0000,
    variableIncomeMinor: 500_0000,
    oneTimeIncomeMinor: 0,
    incomeLoss: false,
    expensesMinor: 1400_0000,
    fixedExpensesMinor: 1000_0000,
    variableExpensesMinor: 400_0000,
    expensesWithoutInflationMinor: 1400_0000,
    inflationImpactMinor: 0,
    savingsMinor: 600_0000,
    savingsRate: 0.3,
    accumulatedSavingsMinor: 600_0000 * (index + 1),
    otherCashFlowsMinor: 0,
    netCashFlowMinor: 600_0000,
    liquidBalanceMinor: 5000_0000 + 600_0000 * (index + 1),
    realLiquidBalanceMinor: null,
    liquidBalanceWithoutInflationMinor: null,
    personalPriceLevel: Math.pow(1.02, (index + 1) / 12),
    personalInflation: 0.02,
    categories: [
      category({ category: 'HOUSING', fixedMinor: 1000_0000, variableRealMinor: 0, variableNominalMinor: 0, annualInflationRate: 0.02 }),
      category(),
    ],
    ...overrides,
  };
}

/** Residuals that look like real spending noise: skewed, with occasional spikes. */
function residualFixture(length: number, seed = 7): SimulationForecast['residuals'] {
  const random = mulberry32(seed);
  const months = monthRange('2024-01', addMonths('2024-01', length - 1));
  const groceries = months.map((_, i) => (i < 3 ? null : (random() - 0.5) * 120_0000 + (random() < 0.1 ? 300_0000 : 0)));
  const income = months.map((_, i) => (i < 3 ? null : (random() - 0.5) * 200_0000));
  return { months, income, categories: { GROCERIES: groceries, HOUSING: months.map(() => null) } };
}

function forecast(horizon = 12, residualMonths = 24): SimulationForecast {
  return {
    months: Array.from({ length: horizon }, (_, i) => month(i)),
    residuals: residualFixture(residualMonths),
    startingBalanceMinor: 5000_0000,
  };
}

const shocks = [-0.003, -0.001, 0, 0.001, 0.002, 0.004, -0.002, 0.001];

describe('random numbers and quantiles', () => {
  it('mulberry32 is deterministic and uniform-looking', () => {
    const a = mulberry32(42);
    const b = mulberry32(42);
    const first = Array.from({ length: 1000 }, () => a());
    expect(first).toEqual(Array.from({ length: 1000 }, () => b()));
    expect(Math.min(...first)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...first)).toBeLessThan(1);
    expect(first.reduce((sum, value) => sum + value, 0) / first.length).toBeCloseTo(0.5, 1);
    expect(mulberry32(43)()).not.toBe(mulberry32(42)());
  });

  it('derives a stable 32-bit seed from a fingerprint', () => {
    expect(seedFromHex('ffffffff00')).toBe(2_147_483_647);
    expect(seedFromHex('0000002a')).toBe(42);
    expect(seedFromHex('zz')).toBe(0);
  });

  it('interpolates quantiles like NumPy (type 7)', () => {
    const sorted = Float64Array.from([1, 2, 3, 4]);
    expect(quantileSorted(sorted, 0.5)).toBe(2.5);
    expect(quantileSorted(sorted, 0)).toBe(1);
    expect(quantileSorted(sorted, 1)).toBe(4);
    expect(quantileSorted(sorted, 0.1)).toBeCloseTo(1.3, 10);
    const summary = summarizeSample(Float64Array.from([5, 1, 4, 2, 3]));
    expect(summary).toMatchObject({ p50: 3, mean: 3, p25: 2, p75: 4 });
  });
});

describe('residual alignment and interval checks', () => {
  it('keeps only months where every modeled series was validated', () => {
    const aligned = alignResiduals({
      months: ['2026-01', '2026-02', '2026-03', '2026-04'],
      income: [null, 10, 20, 30],
      categories: { A: [1, 2, null, 4], B: [5, 6, 7, 8], NEVER: [null, null, null, null] },
    });
    expect(aligned.months).toEqual(['2026-02', '2026-04']);
    expect(aligned.income).toEqual([10, 30]);
    expect(aligned.categories).toEqual({ A: [2, 4], B: [6, 8] });
    expect(aligned.dropped).toEqual(['NEVER']);
    // Income error minus spending errors: more income or less spending than forecast.
    expect(netResiduals(aligned)).toEqual([10 - 2 - 6, 30 - 4 - 8]);
  });

  it('measures how often past-only intervals contained the next error', () => {
    const random = mulberry32(3);
    const errors = Array.from({ length: 200 }, () => random() - 0.5);
    const coverage = intervalCoverage(errors)!;
    const p90 = coverage.find((row) => row.nominal === 0.9)!;
    expect(p90.count).toBe(194);
    // Stationary noise: an empirical 90% interval covers about 90%.
    expect(p90.observed).toBeGreaterThan(0.8);
    expect(p90.observed).toBeLessThan(0.97);
    expect(intervalCoverage(errors.slice(0, 10))).toBeNull();
  });

  it('widens small samples by √(1 + 1/n)', () => {
    expect(smallSampleScale(4)).toBeCloseTo(Math.sqrt(1.25), 12);
    expect(smallSampleScale(0)).toBe(1);
  });

  it('turns an index into month-to-month changes of its annual rate, skipping gaps', () => {
    const monthly = annualToMonthly(0.03);
    const points = new Map(monthRange('2020-01', '2022-12').map((m, i) => [m, 100 * Math.pow(1 + monthly, i)]));
    const steady = annualRateChanges({ points });
    expect(steady).toHaveLength(36 - 13);
    for (const change of steady) expect(change).toBeCloseTo(0, 10);
    points.delete('2021-06');
    expect(annualRateChanges({ points }).length).toBeLessThan(steady.length);
  });
});

describe('centring', () => {
  it('(no double counting) removes the bias of spiky errors but keeps their spread', () => {
    // A model fitted on all months already includes a past €900 spike in its
    // mean; its validation errors still contain the spike as a surprise.
    const residuals = {
      months: monthRange('2025-01', '2025-12'),
      income: null,
      categories: { OTHER: [-100, -100, -100, -100, -100, 900, -100, -100, -100, -100, -100, -100] },
    };
    const months = Array.from({ length: 12 }, (_, i) =>
      month(i, { categories: [category({ category: 'OTHER', variableNominalMinor: 183_0000 })], variableIncomeMinor: 0 }),
    );
    const scaled = { ...residuals, categories: { OTHER: residuals.categories.OTHER.map((value) => value * 10_000) } };
    const result = simulate({ months, residuals: scaled, startingBalanceMinor: null }, { simulations: 4000, seed: 2, inflationShocks: [], minimumBalanceMinor: null });
    const expenses = result.months[0].expenses;
    // Mean stays at the point forecast (fixed 0 + 183) instead of 183 + 0.33 × 900.
    expect(Math.abs(expenses.mean - 183_0000)).toBeLessThan(15_0000);
    expect(expenses.p95).toBeGreaterThan(900_0000);
  });
});

describe('simulate', () => {
  const options = { simulations: 2000, seed: 1234, inflationShocks: shocks, minimumBalanceMinor: 4000_0000 };

  it('(25) identical seeds give identical results; different seeds differ', () => {
    const a = simulate(forecast(), options);
    const b = simulate(forecast(), options);
    expect(b).toEqual(a);
    const c = simulate(forecast(), { ...options, seed: 99 });
    expect(c.months[5].savings.p50).not.toBe(a.months[5].savings.p50);
  });

  it('(26, 27) quantiles are ordered P5 ≤ P10 ≤ P25 ≤ P50 ≤ P75 ≤ P90 ≤ P95', () => {
    const result = simulate(forecast(24), options);
    for (const row of result.months) {
      for (const q of [row.income, row.expenses, row.savings, row.netCashFlow, row.accumulatedSavings, row.liquidBalance!]) {
        expect(q.p5).toBeLessThanOrEqual(q.p10);
        expect(q.p10).toBeLessThanOrEqual(q.p25);
        expect(q.p25).toBeLessThanOrEqual(q.p50);
        expect(q.p50).toBeLessThanOrEqual(q.p75);
        expect(q.p75).toBeLessThanOrEqual(q.p90);
        expect(q.p90).toBeLessThanOrEqual(q.p95);
      }
    }
  });

  it('is centred on the deterministic forecast and widens with the horizon', () => {
    const result = simulate(forecast(24), options);
    const first = result.months[0];
    // Fixed parts are exact; variable parts move with resampled errors.
    expect(first.expenses.p5).toBeGreaterThanOrEqual(1000_0000);
    expect(Math.abs(first.savings.p50 - 600_0000)).toBeLessThan(150_0000);
    // Errors are centred: the average simulation matches the point forecast
    // (up to clamping at zero spending and the inflation paths).
    expect(Math.abs(result.months[23].accumulatedSavings.mean - 24 * 600_0000)).toBeLessThan(150_0000);
    const width = (k: number) => result.months[k].accumulatedSavings.p90 - result.months[k].accumulatedSavings.p10;
    expect(width(23)).toBeGreaterThan(width(0) * 2);
    expect(result.quality).toBe('CALIBRATED');
    expect(result.residualMonths).toBe(21);
    expect(result.coverage).not.toBeNull();
  });

  it('reports risk probabilities between zero and one', () => {
    const result = simulate(forecast(), options);
    for (const row of result.months) {
      expect(row.probabilityNegativeCashFlow).toBeGreaterThanOrEqual(0);
      expect(row.probabilityNegativeCashFlow).toBeLessThanOrEqual(1);
      expect(row.probabilityBelowMinimum).not.toBeNull();
    }
    expect(result.risk.anyNegativeCashFlow).toBeGreaterThanOrEqual(result.months[0].probabilityNegativeCashFlow);
    const noBalance = simulate({ ...forecast(), startingBalanceMinor: null }, options);
    expect(noBalance.months[0].liquidBalance).toBeNull();
    expect(noBalance.risk.anyBelowMinimum).toBeNull();
  });

  it('a deficit budget is very likely to run cash flow negative', () => {
    const deficit = forecast();
    deficit.months = deficit.months.map((row) => ({ ...row, fixedIncomeMinor: 500_0000 }));
    const result = simulate(deficit, options);
    expect(result.months[0].probabilityNegativeCashFlow).toBeGreaterThan(0.95);
    expect(result.risk.negativeAccumulatedSavingsAtEnd).toBeGreaterThan(0.95);
  });

  it('does not perturb fixed payments or one-time items', () => {
    const fixedOnly = forecast(6);
    fixedOnly.months = fixedOnly.months.map((row) => ({
      ...row,
      variableIncomeMinor: 0,
      categories: [category({ category: 'HOUSING', fixedMinor: 1000_0000, oneTimeMinor: 50_0000, variableNominalMinor: 0, annualInflationRate: null })],
    }));
    fixedOnly.residuals = { months: [], income: null, categories: {} };
    const insufficient = simulate(fixedOnly, options);
    expect(insufficient.quality).toBe('INSUFFICIENT');
    expect(insufficient.months).toEqual([]);
    expect(insufficient.warnings.map((w) => w.code)).toContain('UNCERTAINTY_NOT_ESTIMATED');
  });

  it('labels short error histories as indicative', () => {
    const result = simulate(forecast(6, 8), options);
    expect(result.quality).toBe('INDICATIVE');
    expect(result.warnings.map((w) => w.code)).toEqual(expect.arrayContaining(['LIMITED_UNCERTAINTY_DATA', 'COVERAGE_NOT_VALIDATED']));
  });

  it('caps the number of simulations', () => {
    const result = simulate(forecast(1), { ...options, simulations: 1_000_000 });
    expect(result.simulations).toBe(20_000);
  });
});

describe('goal simulation', () => {
  const goal = (overrides: Partial<GoalSpec>): GoalSpec => ({
    id: 'g',
    name: 'Goal',
    priority: 1,
    targetMinor: 3000_0000,
    allocatedMinor: 0,
    targetMonth: '2027-12',
    inflationAdjusted: false,
    fundingRule: 'SURPLUS',
    monthlyContributionMinor: null,
    ...overrides,
  });
  const options = { simulations: 2000, seed: 5, inflationShocks: shocks, minimumBalanceMinor: null };

  it('(28) goal probabilities stay between zero and one and follow priorities', () => {
    const goals = [
      goal({ id: 'emergency', priority: 1, targetMinor: 3000_0000, targetMonth: '2027-06' }),
      goal({ id: 'car', priority: 2, targetMinor: 6000_0000, targetMonth: '2027-12' }),
      goal({ id: 'house', priority: 3, targetMinor: 100_000_0000, targetMonth: '2027-12' }),
    ];
    const result = simulate(forecast(), { ...options, goals });
    for (const row of result.goals) {
      expect(row.probability).not.toBeNull();
      expect(row.probability!).toBeGreaterThanOrEqual(0);
      expect(row.probability!).toBeLessThanOrEqual(1);
    }
    const [emergency, car, house] = result.goals;
    // €600/month: €3,000 by month 6 is likely, the car after it, the house is out of reach.
    expect(emergency.probability!).toBeGreaterThan(0.5);
    expect(car.probability!).toBeLessThan(emergency.probability!);
    expect(house.probability).toBe(0);
    expect(house.completion.p50).toBeNull();
    expect(emergency.completion.p10! <= emergency.completion.p90!).toBe(true);
  });

  it('(35) never allocates more than the surplus: the same money is not counted twice', () => {
    // Two goals that each could absorb the whole surplus.
    const goals = [
      goal({ id: 'a', priority: 1, targetMinor: 5000_0000, targetMonth: '2027-12' }),
      goal({ id: 'b', priority: 2, targetMinor: 5000_0000, targetMonth: '2027-12' }),
    ];
    const result = simulate(forecast(), { ...options, goals });
    const [a, b] = result.goals;
    // Total surplus over 12 months is about €7,200: both cannot be fully funded.
    const total = a.allocatedAtTarget!.p50 + b.allocatedAtTarget!.p50;
    expect(total).toBeLessThan(result.months[11].accumulatedSavings.p90 + 1);
    expect(a.probability! + b.probability!).toBeLessThan(1.5);
    expect(b.probability!).toBeLessThan(a.probability!);
  });

  it('raises inflation-adjusted targets', () => {
    const plain = simulate(forecast(), { ...options, goals: [goal({ targetMinor: 6900_0000 })] });
    const adjusted = simulate(forecast(), { ...options, goals: [goal({ targetMinor: 6900_0000, inflationAdjusted: true })] });
    expect(adjusted.goals[0].probability!).toBeLessThan(plain.goals[0].probability!);
  });

  it('cannot evaluate a target date beyond the horizon', () => {
    const result = simulate(forecast(), { ...options, goals: [goal({ targetMonth: '2030-01' })] });
    expect(result.goals[0].probability).toBeNull();
    expect(result.goals[0].expectedShortfallMinor).toBeNull();
  });
});

describe('simulate on an engine forecast', () => {
  it('runs end to end on buildForecast output with real residuals', () => {
    const today = '2026-12-10';
    const history = monthRange('2024-01', '2026-11');
    const random = mulberry32(11);
    // A different shop every month (letters: digits are ignored when grouping payments).
    const letters = (i: number) => String.fromCharCode(65 + (i % 26)) + String.fromCharCode(65 + Math.floor(i / 26));
    const growing = (coicop: string): PriceObservation[] =>
      monthRange('2022-01', '2026-11').map((period, i) => ({
        coicop, period, index: 100 * Math.pow(1 + annualToMonthly(0.03), i), indexBase: 'I25', annualRate: null, monthlyRate: null, status: null,
      }));
    const prices = new PriceIndexStore([...growing('CP01'), ...growing('TOTAL')]);
    const raw = [
      ...statementBounds('s1', '2024-01-01', '2026-11-30'),
      ...history.map((m) => tx(`${m}-27`, 2500, 'INCOME', { importId: 's1', description: 'ACME PAYROLL', merchant: 'ACME PAYROLL', category: 'SALARY' })),
      ...history.map((m, i) => tx(`${m}-15`, (300 + random() * 200).toFixed(2), 'EXPENSE', { importId: 's1', description: `SHOP ${letters(i)}`, merchant: `SHOP ${letters(i)}`, category: 'GROCERIES' })),
    ];
    const { transactions } = normalizeTransactions(raw, { timezone: 'UTC' });
    const dataset = aggregateMonthly(transactions, { currency: 'EUR', timezone: 'UTC', today });
    const patterns = mergePatterns(detectRecurring(transactions, { today }), [], { today });
    const mapping = (c: string, coicop: string | null) => ({ category: c, coicop, excluded: c === 'SALARY', source: 'DEFAULT' as const });
    const result = buildForecast({
      currency: 'EUR',
      today,
      horizon: 12,
      dataset,
      transactions,
      patterns,
      seriesByCategory: new Map([['GROCERIES', resolveCategorySeries(mapping('GROCERIES', 'CP01'), prices)]]),
      general: resolveCategorySeries(mapping('ALL', null), prices),
      basketWeights: [{ category: 'GROCERIES', weight: 1 }],
      scenario: { name: 'BASELINE', shift: 0 },
      startingBalance: { amountMinor: 1000_0000, asOf: '2026-11-30' },
    });
    expect(result.residuals.months).toHaveLength(35);
    expect(result.residuals.categories.GROCERIES.filter((value) => value !== null).length).toBeGreaterThan(20);
    const simulation = simulate(result, { simulations: 1000, seed: 1, inflationShocks: [], minimumBalanceMinor: 0 });
    expect(simulation.quality).toBe('CALIBRATED');
    // Groceries vary by ±€100: savings range is a few hundred euros, centred near the point forecast.
    const first = simulation.months[0];
    expect(first.savings.p90 - first.savings.p10).toBeGreaterThan(100_0000);
    expect(first.savings.p90 - first.savings.p10).toBeLessThan(600_0000);
    expect(Math.abs(first.savings.p50 - result.months[0].savingsMinor)).toBeLessThan(100_0000);
    expect(simulation.warnings.map((w) => w.code)).toContain('INFLATION_UNCERTAINTY_UNAVAILABLE');
  });
});
