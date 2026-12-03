/**
 * Reference benchmark computed by hand from a real statement (December 2026):
 * the engine must reproduce its baseline forecast and its backtest errors
 * when given the same inputs. See testing/benchmark-2026-12.json.
 */
import { aggregateMonthly } from '../aggregate/monthly';
import { rollingOrigin } from '../backtest/backtest';
import { monthRange } from '../calendar';
import { PriceIndexStore, resolveCategorySeries, type PriceObservation } from '../inflation/price-series';
import { annualToMonthly } from '../inflation/rates';
import { historicalMean, movingAverage, naive, simpleExponentialSmoothing } from '../models/models';
import { normalizeTransactions } from '../normalize/normalize';
import { detectRecurring } from '../recurring/detect';
import { mergePatterns } from '../recurring/schedule';
import { statementBounds, tx } from '../testing/fixtures';
import benchmark from '../testing/benchmark-2026-12.json';
import { buildForecast } from './engine';

const { forecastParameters: params, expectedForecast: expected } = benchmark;
const euros = (minor: number) => minor / 10_000;
const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

describe('benchmark: backtest of the real residual series', () => {
  const values = benchmark.realResiduals.values;
  const mae = (model: Parameters<typeof rollingOrigin>[1]) => {
    const points = rollingOrigin(values, model, { firstOrigin: 3 });
    expect(points).toHaveLength(benchmark.training.validationObservations);
    return sum(points.map((point) => Math.abs(point.predicted - point.actual))) / points.length;
  };

  it('reproduces each model’s one-month-ahead MAE', () => {
    const expectedMae = benchmark.training.modelMAE;
    expect(mae(naive)).toBeCloseTo(expectedMae.naive, 2);
    expect(mae(movingAverage(3))).toBeCloseTo(expectedMae.movingAverage3, 2);
    expect(mae(historicalMean)).toBeCloseTo(expectedMae.historicalMean, 2);
    // SES with α = 0.5, level started at the first observation.
    expect(mae(simpleExponentialSmoothing(0.5))).toBeCloseTo(expectedMae.exponentialSmoothing, 2);
  });
});

describe('benchmark: 12-month baseline forecast', () => {
  const today = '2026-12-01';
  const history = monthRange('2025-12', '2026-11');
  const monthly = annualToMonthly(params.annualInflation);
  // General prices rise at the assumed rate; November is the reference month.
  const prices: PriceObservation[] = monthRange('2024-01', '2026-11').map((period, index, all) => ({
    coicop: 'TOTAL',
    period,
    index: 100 * Math.pow(1 + monthly, index - (all.length - 1)),
    indexBase: 'I25',
    annualRate: null,
    monthlyRate: null,
    status: null,
  }));
  const store = new PriceIndexStore(prices);
  const priceOf = new Map(prices.map((row) => [row.period, row.index]));

  // Same real basket every month (one new shop each month, so it is not a
  // recurring pattern), a fixed housing payment and a stable salary.
  const raw = [
    ...statementBounds('s1', '2025-12-01', '2026-11-30'),
    ...history.map((month) =>
      tx(`${month}-05`, params.monthlyFixedExpenses, 'EXPENSE', { importId: 's1', description: 'HOUSING PAYMENT', merchant: 'HOUSING PAYMENT', category: 'HOUSING' }),
    ),
    ...history.map((month) =>
      tx(`${month}-28`, params.monthlyIncome, 'INCOME', { importId: 's1', description: 'ACME PAYROLL', merchant: 'ACME PAYROLL', category: 'SALARY' }),
    ),
    ...history.map((month, index) =>
      tx(`${month}-15`, ((params.monthlyRealVariableExpenses * priceOf.get(month)!) / 100).toFixed(4), 'EXPENSE', {
        importId: 's1',
        description: `STORE ${String.fromCharCode(65 + index)}`,
        merchant: `STORE ${String.fromCharCode(65 + index)}`,
        category: 'SHOPPING',
      }),
    ),
  ];
  const { transactions } = normalizeTransactions(raw, { timezone: 'UTC' });
  const general = resolveCategorySeries({ category: 'ALL', coicop: null, excluded: false, source: 'DEFAULT' }, store);
  const result = buildForecast({
    currency: 'EUR',
    today,
    horizon: params.horizonMonths,
    dataset: aggregateMonthly(transactions, { currency: 'EUR', timezone: 'UTC', today }),
    transactions,
    patterns: mergePatterns(detectRecurring(transactions, { today }), [], { today }),
    seriesByCategory: new Map(),
    general,
    basketWeights: [],
    scenario: { name: 'CUSTOM', shift: 0, generalAnnualRate: params.annualInflation },
    startingBalance: { amountMinor: Math.round(params.startingBalance * 10_000), asOf: '2026-11-30' },
  });
  // The statement anchors add €0.01 rows; a cent of rounding a month is allowed.
  const CENT = 2;

  it('starts in December from the November closing balance', () => {
    expect(result.firstMonth).toBe('2026-12');
    expect(euros(result.startingBalanceMinor!)).toBeCloseTo(params.startingBalance, CENT);
  });

  it('matches the first month', () => {
    const first = result.months[0];
    expect(euros(first.incomeMinor)).toBeCloseTo(expected.firstMonth.income, CENT);
    expect(Math.abs(euros(first.expensesMinor) - expected.firstMonth.expenses)).toBeLessThan(0.03);
    expect(Math.abs(euros(first.savingsMinor) - expected.firstMonth.savings)).toBeLessThan(0.03);
  });

  it('matches the annual totals and closing balance', () => {
    const months = result.months;
    expect(euros(sum(months.map((m) => m.incomeMinor)))).toBeCloseTo(expected.annual.income, CENT);
    expect(Math.abs(euros(sum(months.map((m) => m.expensesMinor))) - expected.annual.expenses)).toBeLessThan(0.1);
    expect(Math.abs(euros(months.at(-1)!.accumulatedSavingsMinor) - expected.annual.savings)).toBeLessThan(0.1);
    expect(Math.abs(euros(months.at(-1)!.liquidBalanceMinor!) - expected.annual.closingBalance)).toBeLessThan(0.1);
  });

  it('matches the no-inflation counterfactual and the cost of inflation', () => {
    const months = result.months;
    expect(Math.abs(euros(months.at(-1)!.liquidBalanceWithoutInflationMinor!) - expected.withoutInflation.closingBalance)).toBeLessThan(0.1);
    expect(Math.abs(euros(sum(months.map((m) => m.inflationImpactMinor))) - expected.annualInflationImpact)).toBeLessThan(0.1);
  });
});
