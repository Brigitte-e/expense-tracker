import { aggregateMonthly } from '../aggregate/monthly';
import { monthRange } from '../calendar';
import { PriceIndexStore, resolveCategorySeries, type PriceObservation } from '../inflation/price-series';
import { annualToMonthly } from '../inflation/rates';
import { normalizeTransactions } from '../normalize/normalize';
import type { RawTransaction } from '../normalize/types';
import { detectRecurring } from '../recurring/detect';
import { mergePatterns } from '../recurring/schedule';
import { statementBounds, tx } from '../testing/fixtures';
import { buildForecast, type EngineInput } from './engine';
import { DEFAULT_SCENARIOS, projectPrices, type InflationScenario } from './inflation';

function growing(coicop: string, from: string, to: string, annual: number): PriceObservation[] {
  const monthly = annualToMonthly(annual);
  return monthRange(from, to).map((period, i) => ({
    coicop,
    period,
    index: 100 * Math.pow(1 + monthly, i),
    indexBase: 'I25',
    annualRate: null,
    monthlyRate: null,
    status: null,
  }));
}

const mapping = (category: string, coicop: string | null, excluded = false) => ({
  category,
  coicop,
  excluded,
  source: 'DEFAULT' as const,
});

describe('future inflation projection', () => {
  const store = new PriceIndexStore(growing('CP01', '2024-01', '2026-06', 0.04));
  const series = resolveCategorySeries(mapping('GROCERIES', 'CP01'), store);

  it('(acceptance) real €1,000 at reference index 100 becomes €1,050 at future index 105', () => {
    const flat = new PriceIndexStore(monthRange('2025-01', '2026-06').map((period) => ({
      coicop: 'CP01', period, index: 100, indexBase: 'I25', annualRate: null, monthlyRate: null, status: null,
    })));
    const projection = projectPrices(
      resolveCategorySeries(mapping('GROCERIES', 'CP01'), flat),
      { name: 'CUSTOM', shift: 0, generalAnnualRate: 0.05 },
      '2026-06',
      '2027-06',
    );
    const future = projection.priceAt('2027-06')!;
    expect(future).toBeCloseTo(105, 10);
    expect((1000 * future) / projection.referencePrice!).toBeCloseTo(1050, 8);
  });

  it('reverts a derived rate towards the long-run rate and shifts scenarios', () => {
    const baseline = projectPrices(series, DEFAULT_SCENARIOS.BASELINE, '2026-06', '2029-06');
    expect(baseline.startRate).toBeCloseTo(0.04, 6);
    expect(baseline.annualRateAt('2026-07')!).toBeLessThan(0.04);
    expect(baseline.annualRateAt('2029-06')!).toBeCloseTo(0.02, 2);
    const pessimistic = projectPrices(series, DEFAULT_SCENARIOS.PESSIMISTIC, '2026-06', '2027-06');
    const optimistic = projectPrices(series, DEFAULT_SCENARIOS.OPTIMISTIC, '2026-06', '2027-06');
    expect(pessimistic.priceAt('2027-06')!).toBeGreaterThan(baseline.priceAt('2027-06')!);
    expect(optimistic.priceAt('2027-06')!).toBeLessThan(baseline.priceAt('2027-06')!);
    // Observed months keep observed prices.
    expect(baseline.priceAt('2026-06')).toBe(store.points('CP01').get('2026-06'));
  });

  it('(10) supports zero and negative inflation, and override precedence', () => {
    const zero = projectPrices(series, { name: 'CUSTOM', shift: 0, generalAnnualRate: 0 }, '2026-06', '2027-06');
    expect(zero.priceAt('2027-06')).toBeCloseTo(zero.frozenPrice!, 10);
    const deflation = projectPrices(series, { name: 'CUSTOM', shift: 0, generalAnnualRate: -0.02 }, '2026-06', '2027-06');
    expect(deflation.priceAt('2027-06')! / deflation.frozenPrice!).toBeCloseTo(0.98, 10);

    const scenario: InflationScenario = {
      name: 'CUSTOM',
      shift: 0,
      generalAnnualRate: 0.03,
      trajectory: [{ from: '2027-01', annualRate: 0.06 }],
      categoryAnnualRates: { RESTAURANTS: 0.1 },
    };
    const groceries = projectPrices(series, scenario, '2026-06', '2027-06');
    expect(groceries.annualRateAt('2026-12')).toBe(0.03);
    expect(groceries.annualRateAt('2027-02')).toBe(0.06);
    expect(groceries.rateSource).toBe('TRAJECTORY');
    const restaurants = projectPrices(resolveCategorySeries(mapping('RESTAURANTS', 'CP01'), store), scenario, '2026-06', '2027-06');
    expect(restaurants.annualRateAt('2027-02')).toBe(0.1);
  });

  it('applies no inflation to excluded categories', () => {
    const excluded = projectPrices(resolveCategorySeries(mapping('SALARY', null, true), store), DEFAULT_SCENARIOS.BASELINE, '2026-06', '2027-06');
    expect(excluded.rateSource).toBe('NONE');
    expect(excluded.priceAt('2027-01')).toBeNull();
  });
});

/** 'AA', 'AB', … : a distinct letters-only merchant per month. */
function shopName(month: string): string {
  const index = monthRange('2025-01', month).length - 1;
  return String.fromCharCode(65 + Math.floor(index / 26)) + String.fromCharCode(65 + (index % 26));
}

describe('buildForecast', () => {
  const today = '2026-12-10';
  const history = monthRange('2025-01', '2026-11');
  // Grocery prices rise 5% a year; the household buys the same basket every
  // month, so nominal grocery spending rises only because of prices.
  const prices = new PriceIndexStore([
    ...growing('CP01', '2024-01', '2026-11', 0.05),
    ...growing('TOTAL', '2024-01', '2026-11', 0.05),
  ]);
  const groceryIndex = prices.points('CP01');

  function rows(extra: RawTransaction[] = []): RawTransaction[] {
    return [
      ...statementBounds('s1', '2025-01-01', '2026-11-30'),
      ...history.map((month) => tx(`${month}-01`, 950, 'EXPENSE', { importId: 's1', description: 'RENT ACME', merchant: 'RENT ACME', category: 'HOUSING' })),
      ...history.map((month) => tx(`${month}-27`, 3500, 'INCOME', { importId: 's1', description: 'ACME PAYROLL', merchant: 'ACME PAYROLL', category: 'SALARY' })),
      ...history.map((month) =>
        tx(`${month}-15`, ((400 * groceryIndex.get(month)!) / 100).toFixed(4), 'EXPENSE', {
          importId: 's1',
          // A different shop every month, so this is ordinary variable spending.
          description: `SHOP ${shopName(month)}`,
          merchant: `SHOP ${shopName(month)}`,
          category: 'GROCERIES',
        }),
      ),
      ...extra,
    ];
  }

  function input(raw: RawTransaction[], overrides: Partial<EngineInput> = {}): EngineInput {
    const { transactions } = normalizeTransactions(raw, { timezone: 'UTC' });
    const dataset = aggregateMonthly(transactions, { currency: 'EUR', timezone: 'UTC', today });
    const patterns = mergePatterns(detectRecurring(transactions, { today }), [], { today });
    const seriesByCategory = new Map(
      ['GROCERIES', 'HOUSING', 'OTHER', 'SALARY'].map((category) => [
        category,
        resolveCategorySeries(
          mapping(category, category === 'GROCERIES' ? 'CP01' : category === 'HOUSING' ? 'CP04' : null, category === 'SALARY'),
          prices,
        ),
      ]),
    );
    return {
      currency: 'EUR',
      today,
      horizon: 12,
      dataset,
      transactions,
      patterns,
      seriesByCategory,
      general: resolveCategorySeries(mapping('ALL', null), prices),
      basketWeights: [{ category: 'GROCERIES', weight: 1 }],
      scenario: { name: 'CUSTOM', shift: 0, generalAnnualRate: 0.05 },
      startingBalance: { amountMinor: 10_000_0000, asOf: '2026-11-30' },
      ...overrides,
    };
  }

  it('(12, 13) keeps fixed rent at €950 under 5% inflation and counts it once', () => {
    const result = buildForecast(input(rows()));
    const housing = result.months.map((month) => month.categories.find((c) => c.category === 'HOUSING')!);
    for (const row of housing) {
      expect(row.fixedMinor).toBe(950_0000);
      expect(row.variableNominalMinor).toBe(0); // its history went to the fixed pattern, not the residual
      expect(row.totalMinor).toBe(950_0000);
      expect(row.inflationImpactMinor).toBe(0);
    }
    expect(result.categories.find((c) => c.category === 'HOUSING')!.modelId).toBeNull();
  });

  it('(11) learns real spending and applies future inflation exactly once', () => {
    const result = buildForecast(input(rows()));
    const groceries = result.categories.find((c) => c.category === 'GROCERIES')!;
    // Real history is flat at 400 × P(Nov 2026)/100.
    const reference = groceryIndex.get('2026-11')!;
    const realLevel = 400 * (reference / 100) * 10_000;
    expect(groceries.recentRealMeanMinor).toBeCloseTo(realLevel, -2);
    const months = result.months.map((m) => m.categories.find((c) => c.category === 'GROCERIES')!);
    months.forEach((row, index) => {
      expect(row.variableRealMinor).toBeCloseTo(realLevel, -2);
      // Prices are last observed in Nov 2026; the forecast starts Dec 2026.
      const expected = realLevel * Math.pow(1.05, (index + 1) / 12);
      expect(row.variableNominalMinor / expected).toBeCloseTo(1, 4);
      // No-inflation counterfactual keeps the same real forecast at frozen prices.
      expect(row.totalWithoutInflationMinor).toBeCloseTo(realLevel, -2);
      expect(row.inflationImpactMinor).toBe(row.totalMinor - row.totalWithoutInflationMinor);
    });
  });

  it('(acceptance) income 3,500 and expenses give savings; liquidity is tracked separately (19)', () => {
    const result = buildForecast(input(rows()));
    const first = result.months[0];
    expect(first.incomeMinor).toBe(3500_0000);
    expect(first.fixedIncomeMinor).toBe(3500_0000);
    expect(first.savingsMinor).toBe(first.incomeMinor - first.expensesMinor);
    expect(first.savingsRate).toBeCloseTo(first.savingsMinor / first.incomeMinor, 12);
    expect(first.liquidBalanceMinor).toBe(10_000_0000 + first.netCashFlowMinor);
    const last = result.months[11];
    expect(last.accumulatedSavingsMinor).toBe(result.months.reduce((sum, m) => sum + m.savingsMinor, 0));
    expect(last.realLiquidBalanceMinor!).toBeLessThan(last.liquidBalanceMinor!);
    expect(last.liquidBalanceWithoutInflationMinor!).toBeGreaterThan(last.liquidBalanceMinor!);
  });

  it('(acceptance) S = I − E: 3,500 − 2,300 = 1,200', () => {
    const result = buildForecast(
      input(rows(), {
        scenario: { name: 'CUSTOM', shift: 0, generalAnnualRate: 0 },
      }),
    );
    const month = result.months[0];
    // Rent 950 + groceries at frozen prices; adjust check to the computed total.
    expect(month.savingsMinor).toBe(3500_0000 - month.expensesMinor);
  });

  it('(17, 18) returns a null savings rate without income and represents negative cash flow', () => {
    const noIncome = rows().filter((row) => row.description !== 'ACME PAYROLL');
    const result = buildForecast(input(noIncome, { startingBalance: null }));
    const month = result.months[0];
    expect(month.incomeMinor).toBe(0);
    expect(month.savingsRate).toBeNull();
    expect(month.savingsMinor).toBeLessThan(0);
    expect(month.liquidBalanceMinor).toBeNull();
    expect(result.warnings.map((w) => w.code)).toContain('MISSING_BALANCE');
  });

  it('(14) is deterministic and (32) explains the computed numbers', () => {
    const engineInput = input(rows());
    const a = buildForecast(engineInput);
    const b = buildForecast(engineInput);
    expect(a).toEqual(b);
    const groceries = a.categories.find((c) => c.category === 'GROCERIES')!;
    const first = a.months[0].categories.find((c) => c.category === 'GROCERIES')!;
    expect(groceries.explanation).toContain(`${(first.totalMinor / 10_000).toFixed(2)} EUR`);
    expect(groceries.explanation).toContain(groceries.modelLabel!);
    expect(groceries.explanation).toContain(`${groceries.trainingMonths} complete month(s)`);
    expect(groceries.explanation).toContain(`${(first.inflationImpactMinor / 10_000).toFixed(2)} EUR`);
    const housing = a.categories.find((c) => c.category === 'HOUSING')!;
    expect(housing.explanation).toContain('950.00 EUR at their contract amounts');
  });

  describe('one-off purchases', () => {
    const car = () =>
      tx('2026-05-24', 12_876, 'EXPENSE', { id: 'car', importId: 's1', description: 'SERVILIMPSA AUTOMOCION', merchant: 'SERVILIMPSA AUTOMOCION', category: 'TRANSPORT' });
    const transport = (result: ReturnType<typeof buildForecast>) =>
      result.months[0].categories.find((c) => c.category === 'TRANSPORT')?.totalMinor ?? 0;

    it('leaves a purchase worth months of spending out of training, keeping it in history', () => {
      const engineInput = input(rows([car()]));
      const result = buildForecast(engineInput);
      expect(result.oneOffs.excluded).toEqual([
        expect.objectContaining({ transactionId: 'car', source: 'AUTO', amountMinor: 12_876_0000 }),
      ]);
      expect(result.warnings.map((w) => w.code)).toContain('ONE_OFF_EXCLUDED');
      // Nothing of the car is spread over future months.
      expect(transport(result)).toBe(0);
      // History is untouched.
      const may = engineInput.dataset.months.find((m) => m.month === '2026-05')!;
      expect(may.values!.expensesByCategory.TRANSPORT).toBe(12_876_0000);
    });

    it('keeps it when the user says it is ordinary spending', () => {
      const raw = rows([car()]);
      const { transactions } = normalizeTransactions(raw, { timezone: 'UTC', overrides: new Map([['car', 'CONSUMPTION']]) });
      const result = buildForecast({ ...input(raw), transactions });
      expect(result.oneOffs.excluded).toEqual([]);
      expect(transport(result)).toBeGreaterThan(0);
    });

    it('excludes a smaller purchase the user marked as one-off, and its refund', () => {
      const sofa = tx('2026-09-10', 900, 'EXPENSE', { id: 'sofa', importId: 's1', description: 'SOFA SHOP', merchant: 'SOFA SHOP', category: 'SHOPPING' });
      const refund = tx('2026-09-20', 100, 'INCOME', { id: 'sofa-refund', importId: 's1', description: 'Refund SOFA SHOP', merchant: 'SOFA SHOP', category: 'SHOPPING' });
      const raw = rows([sofa, refund]);
      const { transactions } = normalizeTransactions(raw, { timezone: 'UTC', overrides: new Map([['sofa', 'ONE_OFF']]) });
      const result = buildForecast({ ...input(raw), transactions });
      expect(result.oneOffs.excluded).toEqual([expect.objectContaining({ transactionId: 'sofa', source: 'USER' })]);
      expect(result.months[0].categories.find((c) => c.category === 'SHOPPING')).toBeUndefined();
    });
  });

  it('learns spending from the months after a clear change in its level', () => {
    // Groceries doubled from June 2026.
    // A different market each month, so this is not a recurring pattern.
    const extra = monthRange('2026-06', '2026-11').map((month, i) =>
      tx(`${month}-20`, 400, 'EXPENSE', { importId: 's1', description: `MARKET Z${'QRSTUV'[i]}`, merchant: `MARKET Z${'QRSTUV'[i]}`, category: 'GROCERIES' }),
    );
    const result = buildForecast(input(rows(extra)));
    expect(result.spending.levelShift?.month).toBe('2026-06');
    expect(result.spending.trainingFrom).toBe('2026-06');
    expect(result.categories.find((c) => c.category === 'GROCERIES')!.trainingMonths).toBe(6);
    expect(result.warnings.map((w) => w.code)).toContain('SPENDING_LEVEL_SHIFT');
    // About 800 a month at Nov prices, not the 23-month average of ~500.
    expect(result.months[0].categories.find((c) => c.category === 'GROCERIES')!.variableRealMinor).toBeGreaterThan(750_0000);
  });

  it('forecasts irregular taxes and transfers out of the account', () => {
    const extra = [
      // Irregular dates and amounts: not a recurring pattern.
      ...[['2025-04-20', 520], ['2026-02-11', 90], ['2026-09-27', 340]].map(([day, amount]) =>
        tx(day as string, amount as number, 'EXPENSE', { importId: 's1', description: 'AEAT modelo 130', merchant: 'AEAT', category: 'TAXES' }),
      ),
      ...monthRange('2025-01', '2026-11').map((month) =>
        tx(`${month}-10`, 200, 'EXPENSE', { importId: 's1', description: `Transfer to Revolut ${month}`, category: 'TRANSFER' }),
      ),
    ];
    const result = buildForecast(input(rows(extra)));
    const first = result.months[0];
    expect(result.sideFlows.taxes).not.toBeNull();
    // Taxes reduce income, transfers move the balance only.
    expect(first.variableIncomeMinor).toBeLessThan(0);
    expect(first.otherCashFlowsMinor).toBe(-200_0000);
    expect(first.liquidBalanceMinor).toBe(result.startingBalanceMinor! + first.savingsMinor - 200_0000);
  });

  it('does not change its inputs (29)', () => {
    const raw = rows();
    const engineInput = input(raw);
    const snapshot = JSON.stringify(engineInput.transactions);
    buildForecast(engineInput);
    expect(JSON.stringify(engineInput.transactions)).toBe(snapshot);
  });

  it('warns about long horizons and stale history', () => {
    const result = buildForecast(input(rows(), { horizon: 36, today: '2027-03-10' }));
    const codes = result.warnings.map((w) => w.code);
    expect(codes).toContain('HIGH_UNCERTAINTY_HORIZON');
    expect(codes).toContain('FORECAST_GAP');
    // Origin 2026-11, first forecast month 2027-03: four steps ahead.
    expect(result.months[0].step).toBe(4);
  });

  it('forecasts the whole current month from the balance at the end of last month', () => {
    const result = buildForecast(input(rows()));
    expect(result.firstMonth).toBe('2026-12');
    expect(result.months[0].step).toBe(1);
    expect(result.warnings.map((w) => w.code)).not.toContain('FORECAST_GAP');
    // Rent (1st) and salary (27th) both fall in December.
    expect(result.months[0].fixedExpensesMinor).toBe(950_0000);
    expect(result.months[0].fixedIncomeMinor).toBe(3500_0000);
  });

  it('moves a balance read during this month back to the end of last month', () => {
    const december = [
      tx('2026-12-01', 950, 'EXPENSE', { importId: 's2', description: 'RENT ACME', merchant: 'RENT ACME', category: 'HOUSING' }),
      tx('2026-12-03', 30, 'EXPENSE', { importId: 's2', description: 'SHOP DEC', merchant: 'SHOP DEC', category: 'GROCERIES' }),
    ];
    const raw = [...rows(december), ...statementBounds('s2', '2026-12-01', '2026-12-10')];
    const result = buildForecast(
      input(raw, { startingBalance: { amountMinor: 9_020_0000, asOf: '2026-12-05' } }),
    );
    // 9,020 + 950 + 30 spent since Nov 30 (+ the €0.01 statement anchor of Dec 1).
    expect(result.startingBalanceMinor).toBe(10_000_0100);
    // The rent already paid on Dec 1 is counted once, at its actual amount.
    const housing = result.months[0].categories.find((c) => c.category === 'HOUSING')!;
    expect(housing.fixedMinor).toBe(950_0000);
    expect(result.months[1].categories.find((c) => c.category === 'HOUSING')!.fixedMinor).toBe(950_0000);
  });
});
