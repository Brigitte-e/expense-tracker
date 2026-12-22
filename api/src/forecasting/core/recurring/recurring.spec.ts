import { monthRange } from '../calendar';
import { normalizeTransactions } from '../normalize/normalize';
import type { RawTransaction } from '../normalize/types';
import { tx } from '../testing/fixtures';
import { detectRecurring, patternKey } from './detect';
import { amountIn, mergePatterns, paymentDays, paymentsInMonth, type PatternState } from './schedule';

const today = '2026-06-20';

function detect(rows: RawTransaction[]) {
  const { transactions } = normalizeTransactions(rows, { timezone: 'UTC' });
  return detectRecurring(transactions, { today });
}

function monthly(label: string, months: string[], day: number, amounts: number | number[], overrides: Partial<RawTransaction> = {}) {
  return months.map((month, i) =>
    tx(`${month}-${String(day).padStart(2, '0')}`, Array.isArray(amounts) ? amounts[i] : amounts, 'EXPENSE', {
      description: label,
      merchant: label,
      ...overrides,
    }),
  );
}

function state(key: string, overrides: Partial<PatternState>): PatternState {
  return {
    key,
    status: 'CONFIRMED',
    currency: 'EUR',
    direction: 'OUTFLOW',
    label: 'x',
    category: 'OTHER',
    kind: 'CONSUMPTION',
    frequency: null,
    amountType: null,
    amountMinor: null,
    anchorDay: null,
    nextDate: null,
    endDate: null,
    scheduledChanges: [],
    isSalary: null,
    ...overrides,
  };
}

describe('detectRecurring', () => {
  it('detects a fixed monthly payment with calendar-aware intervals', () => {
    // Paid on the 31st, or the last day of shorter months.
    const days = ['2026-01-31', '2026-02-28', '2026-03-31', '2026-04-30', '2026-05-31'];
    const rows = days.map((day) => tx(day, 950, 'EXPENSE', { description: 'RENT ACME', merchant: 'RENT ACME', category: 'HOUSING' }));
    const [pattern] = detect(rows);
    expect(pattern).toMatchObject({
      frequency: 'MONTHLY',
      amountType: 'FIXED',
      patternClass: 'FIXED_EXPENSE',
      expectedMinor: 950_0000,
      anchorDay: 31,
      nextDate: '2026-06-30',
      active: true,
      category: 'HOUSING',
      occurrences: 5,
    });
    expect(pattern.score).toBeGreaterThan(0.85);
    expect(pattern.score).toBeLessThanOrEqual(1);
  });

  it('records an observed price change of a subscription (€30 → €33 = +10%)', () => {
    const rows = monthly('FIBRA NET', monthRange('2026-01', '2026-06'), 5, [30, 30, 30, 33, 33, 33]);
    const [pattern] = detect(rows);
    expect(pattern.amountType).toBe('FIXED');
    expect(pattern.expectedMinor).toBe(33_0000);
    expect(pattern.priceChanges).toHaveLength(1);
    expect(pattern.priceChanges[0]).toMatchObject({ date: '2026-04-05', previousMinor: 30_0000, newMinor: 33_0000 });
    expect(pattern.priceChanges[0].change).toBeCloseTo(0.1, 12);
  });

  it('classifies varying amounts as variable recurring', () => {
    const rows = monthly('IBERDROLA', monthRange('2026-01', '2026-06'), 12, [80, 95, 70, 60, 75, 90], { category: 'UTILITIES' });
    const [pattern] = detect(rows);
    expect(pattern).toMatchObject({ amountType: 'VARIABLE', patternClass: 'VARIABLE_EXPENSE', frequency: 'MONTHLY' });
    expect(pattern.expectedMinor).toBe(77_5000); // median of the last six
    expect(pattern.priceChanges).toEqual([]);
  });

  it('detects weekly payments and steady monthly income as salary-like', () => {
    const weekly = ['2026-05-04', '2026-05-11', '2026-05-18', '2026-05-25', '2026-06-01'].map((day) =>
      tx(day, 12, 'EXPENSE', { description: 'GYM CLASS', merchant: 'GYM CLASS' }),
    );
    const salary = monthRange('2026-01', '2026-05').map((month) =>
      tx(`${month}-28`, 2400, 'INCOME', { description: 'PAYMENT FROM ACME SL', merchant: 'PAYMENT FROM ACME SL' }),
    );
    const patterns = detect([...weekly, ...salary]);
    expect(patterns.find((p) => p.label === 'GYM CLASS')).toMatchObject({ frequency: 'WEEKLY', anchorDay: 1 });
    expect(patterns.find((p) => p.label === 'PAYMENT FROM ACME SL')).toMatchObject({
      patternClass: 'FIXED_INCOME',
      salaryLike: true,
      kind: 'INCOME_OTHER',
    });
  });

  it('marks overdue patterns inactive and ignores irregular ones', () => {
    const lapsed = monthly('OLD GYM', monthRange('2025-06', '2025-11'), 3, 40);
    const irregular = ['2026-01-02', '2026-01-20', '2026-03-15', '2026-03-17', '2026-06-01'].map((day) =>
      tx(day, 20, 'EXPENSE', { description: 'RANDOM SHOP', merchant: 'RANDOM SHOP' }),
    );
    const patterns = detect([...lapsed, ...irregular]);
    expect(patterns).toHaveLength(1);
    expect(patterns[0]).toMatchObject({ label: 'OLD GYM', active: false });
    expect(patterns[0].scoreParts!.recency).toBeLessThan(1);
  });

  it('judges recency against the end of the data, not today', () => {
    // Statements stop in August; the salary is not "lapsed" because of a gap in imports.
    const salary = monthRange('2025-09', '2026-02').map((month) =>
      tx(`${month}-28`, 3000, 'INCOME', { description: 'ACME PAYROLL', merchant: 'ACME PAYROLL', category: 'SALARY' }),
    );
    const { transactions } = normalizeTransactions(salary, { timezone: 'UTC' });
    const [pattern] = detectRecurring(transactions, { today: '2026-12-01' });
    expect(pattern.active).toBe(true);
    expect(pattern.nextDate).toBe('2026-12-28');
  });

  it('needs equal amounts for two-payment patterns and reports price changes only for outflows', () => {
    const shop = [tx('2025-03-10', 70, 'EXPENSE', { description: 'OYSHO', merchant: 'OYSHO' }), tx('2026-03-10', 30, 'EXPENSE', { description: 'OYSHO', merchant: 'OYSHO' })];
    expect(detect(shop)).toEqual([]);
    const income = monthRange('2026-01', '2026-05').map((month, i) =>
      tx(`${month}-28`, i === 0 ? 125 : 3700, 'INCOME', { description: 'ACME SL', merchant: 'ACME SL' }),
    );
    const [salary] = detect(income);
    expect(salary.priceChanges).toEqual([]);
    expect(salary.expectedMinor).toBe(3700_0000);
  });

  it('ignores paired internal transfers and needs enough payments', () => {
    const rows = monthly('NETFLIX', ['2026-05', '2026-06'], 1, 15);
    expect(detect(rows)).toEqual([]);
  });
});

describe('mergePatterns and scheduling', () => {
  const rows = monthly('RENT ACME', monthRange('2026-01', '2026-06'), 1, 950, { category: 'HOUSING' });
  const { transactions } = normalizeTransactions(rows, { timezone: 'UTC' });
  const detected = detectRecurring(transactions, { today });
  const key = patternKey('EUR', 'OUTFLOW', 'RENT ACME');

  it('models strong detections automatically', () => {
    const [pattern] = mergePatterns(detected, [], { today });
    expect(pattern.modeled).toBe(true);
    expect(pattern.key).toBe(key);
  });

  it('respects rejected, confirmed with edits, and cancelled patterns', () => {
    expect(mergePatterns(detected, [state(key, { status: 'REJECTED' })], { today })[0].modeled).toBe(false);

    const [edited] = mergePatterns(
      detected,
      [state(key, { amountMinor: 1000_0000, anchorDay: 5, scheduledChanges: [{ effectiveMonth: '2026-09', amountMinor: 1100_0000 }] })],
      { today },
    );
    expect(edited).toMatchObject({ status: 'CONFIRMED', modeled: true, expectedMinor: 1000_0000 });
    expect(amountIn(edited, '2026-08')).toBe(1000_0000);
    expect(amountIn(edited, '2026-09')).toBe(1100_0000);

    const [cancelled] = mergePatterns(detected, [state(key, { status: 'CANCELLED', endDate: '2026-08-15' })], { today });
    expect(cancelled.modeled).toBe(true);
    expect(paymentsInMonth(cancelled, '2026-08').count).toBe(1);
    expect(paymentsInMonth(cancelled, '2026-09').count).toBe(0);
  });

  it('adds manual patterns and schedules them calendar-aware', () => {
    const manual = state('manual-1', {
      status: 'MANUAL',
      label: 'Car insurance',
      category: 'INSURANCE',
      frequency: 'ANNUAL',
      amountMinor: 600_0000,
      nextDate: '2026-11-30',
    });
    const merged = mergePatterns([], [manual], { today });
    expect(merged[0]).toMatchObject({ source: 'MANUAL', modeled: true, frequency: 'ANNUAL' });
    expect(paymentDays(merged[0], '2026-07-01', '2028-12-31')).toEqual(['2026-11-30', '2027-11-30', '2028-11-30']);
  });

  it('clamps monthly anchors to short months', () => {
    const [pattern] = mergePatterns(detected, [state(key, { anchorDay: 31, nextDate: '2026-07-31' })], { today });
    expect(paymentDays(pattern, '2026-07-01', '2026-10-31')).toEqual(['2026-07-31', '2026-08-31', '2026-09-30', '2026-10-31']);
  });
});
