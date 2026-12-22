import { aggregateMonthly } from '../aggregate/monthly';
import { monthRange } from '../calendar';
import { fingerprint, stableStringify } from '../fingerprint';
import { PriceIndexStore, resolveCategorySeries, type PriceObservation } from '../inflation/price-series';
import { annualToMonthly } from '../inflation/rates';
import { normalizeTransactions } from '../normalize/normalize';
import type { RawTransaction } from '../normalize/types';
import { buildForecast } from '../projection/engine';
import { detectRecurring, patternKey } from '../recurring/detect';
import { mergePatterns } from '../recurring/schedule';
import { statementBounds, tx } from '../testing/fixtures';
import { applyScenario, BUILT_IN_SCENARIOS, compareForecasts, type ScenarioDefinition } from './scenario';

const today = '2026-12-10';
const history = monthRange('2025-01', '2026-11');

function growing(coicop: string, annual: number): PriceObservation[] {
  const monthly = annualToMonthly(annual);
  return monthRange('2024-01', '2026-11').map((period, i) => ({
    coicop, period, index: 100 * Math.pow(1 + monthly, i), indexBase: 'I25', annualRate: null, monthlyRate: null, status: null,
  }));
}

const raw: RawTransaction[] = [
  ...statementBounds('s1', '2025-01-01', '2026-11-30'),
  ...history.map((m) => tx(`${m}-01`, 950, 'EXPENSE', { importId: 's1', description: 'RENT ACME', merchant: 'RENT ACME', category: 'HOUSING' })),
  ...history.map((m) => tx(`${m}-27`, 3500, 'INCOME', { importId: 's1', description: 'ACME PAYROLL', merchant: 'ACME PAYROLL', category: 'SALARY' })),
  ...history.map((m, i) => tx(`${m}-12`, 200 + (i % 3) * 10, 'EXPENSE', { importId: 's1', description: `BAR ${String.fromCharCode(65 + i)}`, category: 'RESTAURANTS' })),
];
const { transactions } = normalizeTransactions(raw, { timezone: 'UTC' });
const dataset = aggregateMonthly(transactions, { currency: 'EUR', timezone: 'UTC', today });
const patterns = mergePatterns(detectRecurring(transactions, { today }), [], { today });
const store = new PriceIndexStore([...growing('CP11', 0.03), ...growing('TOTAL', 0.03)]);
const mapping = (category: string, coicop: string | null, excluded = false) => ({ category, coicop, excluded, source: 'DEFAULT' as const });
const seriesByCategory = new Map([
  ['RESTAURANTS', resolveCategorySeries(mapping('RESTAURANTS', 'CP11'), store)],
  ['HOUSING', resolveCategorySeries(mapping('HOUSING', null), store)],
  ['SALARY', resolveCategorySeries(mapping('SALARY', null, true), store)],
]);

function run(definition: ScenarioDefinition) {
  const applied = applyScenario(definition, patterns, { firstMonth: '2026-12', currency: 'EUR' });
  return {
    applied,
    result: buildForecast({
      currency: 'EUR',
      today,
      horizon: 12,
      dataset,
      transactions,
      patterns: applied.patterns,
      seriesByCategory,
      general: resolveCategorySeries(mapping('ALL', null), store),
      basketWeights: [{ category: 'RESTAURANTS', weight: 1 }],
      scenario: applied.inflation,
      startingBalance: { amountMinor: 5_000_0000, asOf: '2026-11-30' },
      salaryGrowthAnnual: applied.salaryGrowthAnnual,
      adjustments: applied.adjustments,
    }),
  };
}

const custom = (overrides: ScenarioDefinition['overrides']): ScenarioDefinition => ({ key: 'CUSTOM', name: 'Test', base: 'BASELINE', overrides });
const rentKey = patternKey('EUR', 'OUTFLOW', 'RENT ACME');
const category = <T extends { category: string }>(month: { categories: T[] }, name: string): T =>
  month.categories.find((row) => row.category === name)!;

describe('scenario engine', () => {
  const baseline = run(BUILT_IN_SCENARIOS.BASELINE).result;

  it('what if rent increases by €150 from March?', () => {
    const { result, applied } = run(custom([{ type: 'RECURRING_CHANGE', patternKey: rentKey, from: '2027-03', deltaMinor: 150_0000 }]));
    // months[0] is December 2026, the current month.
    expect(category(result.months[2], 'HOUSING').totalMinor).toBe(950_0000);
    expect(category(result.months[3], 'HOUSING').totalMinor).toBe(1100_0000);
    expect(applied.descriptions[0]).toContain('950.00 → 1100.00');
    const diff = compareForecasts(baseline, result);
    expect(diff.months[3].savingsMinor).toBe(-150_0000);
    expect(diff.totalSavingsMinor).toBe(-150_0000 * 9);
  });

  it('what if inflation reaches 6%? (fixed rent stays unchanged)', () => {
    const { result } = run(custom([{ type: 'INFLATION', annualRate: 0.06 }]));
    const restaurants = result.months.map((month) => category(month, 'RESTAURANTS').totalMinor);
    const base = baseline.months.map((month) => category(month, 'RESTAURANTS').totalMinor);
    expect(restaurants[11]).toBeGreaterThan(base[11]);
    expect(category(result.months[11], 'HOUSING').totalMinor).toBe(950_0000);
    expect(result.months[11].inflationImpactMinor).toBeGreaterThan(baseline.months[11].inflationImpactMinor);
  });

  it('what if restaurant spending decreases by 20%?', () => {
    const { result } = run(custom([{ type: 'CATEGORY_SPENDING', category: 'RESTAURANTS', percent: -0.2, from: '2027-01' }]));
    result.months.forEach((month, i) => {
      const before = baseline.months[i].categories.find((row) => row.category === 'RESTAURANTS')!;
      const after = month.categories.find((row) => row.category === 'RESTAURANTS')!;
      // From January; December is before the change.
      expect(after.variableNominalMinor / before.variableNominalMinor).toBeCloseTo(i === 0 ? 1 : 0.8, 4);
    });
  });

  it('what if salary rises 10%, or there is no income for three months?', () => {
    const raise = run(custom([{ type: 'SALARY_CHANGE', from: '2027-01', percent: 0.1 }])).result;
    expect(raise.months[0].fixedIncomeMinor).toBe(3500_0000);
    expect(raise.months[1].fixedIncomeMinor).toBe(3850_0000);

    const loss = run(custom([{ type: 'INCOME_LOSS', from: '2027-02', months: 3 }])).result;
    expect(loss.months.map((m) => m.incomeMinor > 0)).toEqual([true, true, false, false, false, true, true, true, true, true, true, true]);
    expect(loss.months[4].savingsMinor).toBeLessThan(0);
  });

  it('what if I buy a car next year? (one-time expense counted once, in its month)', () => {
    const { result } = run(custom([{ type: 'ONE_TIME', month: '2027-06', kind: 'EXPENSE', amountMinor: 18_000_0000, category: 'TRANSPORT', label: 'Car' }]));
    const june = result.months.find((m) => m.month === '2027-06')!;
    expect(category(june, 'TRANSPORT').totalMinor).toBe(18_000_0000);
    const diff = compareForecasts(baseline, result);
    expect(diff.totalExpensesMinor).toBe(18_000_0000);
    expect(diff.months.at(-1)!.liquidBalanceMinor).toBe(-18_000_0000);
  });

  it('cancels and adds recurring payments, with later overrides winning', () => {
    const { result } = run(
      custom([
        { type: 'RECURRING_CANCEL', patternKey: rentKey, from: '2027-04' },
        { type: 'RECURRING_NEW', label: 'Gym', from: '2027-02', amountMinor: 40_0000, frequency: 'MONTHLY', direction: 'OUTFLOW', kind: 'CONSUMPTION', category: 'ENTERTAINMENT' },
        { type: 'INFLATION', annualRate: 0.02 },
        { type: 'INFLATION', annualRate: 0.08 },
      ]),
    );
    expect(category(result.months[4], 'HOUSING').totalMinor).toBe(0);
    expect(category(result.months[2], 'ENTERTAINMENT').totalMinor).toBe(40_0000);
    expect(category(result.months[0], 'RESTAURANTS').annualInflationRate).toBe(0.08);
  });

  it('(29) never modifies the historical transactions or patterns it is given', () => {
    const before = stableStringify({ transactions, patterns });
    run(custom([
      { type: 'RECURRING_CHANGE', patternKey: rentKey, from: '2027-03', percent: 0.1 },
      { type: 'RECURRING_CANCEL', patternKey: rentKey, from: '2027-06' },
    ]));
    expect(stableStringify({ transactions, patterns })).toBe(before);
  });
});

describe('fingerprint', () => {
  it('ignores key order but changes with any value', () => {
    expect(fingerprint({ a: 1, b: [1, 2] })).toBe(fingerprint({ b: [1, 2], a: 1 }));
    expect(fingerprint({ a: 1, b: [1, 2] })).not.toBe(fingerprint({ a: 1, b: [2, 1] }));
    expect(fingerprint({ a: undefined, b: null })).toBe(fingerprint({ b: null }));
  });
});
