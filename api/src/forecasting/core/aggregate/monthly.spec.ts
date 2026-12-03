import { normalizeTransactions } from '../normalize/normalize';
import type { RawTransaction } from '../normalize/types';
import { statementBounds, tx } from '../testing/fixtures';
import { aggregateMonthly } from './monthly';

const timezone = 'UTC';

function aggregate(rows: RawTransaction[], today = '2026-06-15', recurring?: Map<string, 'FIXED' | 'VARIABLE'>) {
  const { transactions } = normalizeTransactions(rows, { timezone });
  return aggregateMonthly(transactions, { currency: 'EUR', timezone, today, recurring });
}

function month(dataset: ReturnType<typeof aggregate>, key: string) {
  const found = dataset.months.find((m) => m.month === key);
  if (!found) throw new Error(`no month ${key}`);
  return found;
}

describe('aggregateMonthly', () => {
  it('computes income, expenses and savings S = I − E (acceptance: 3500 − 2300 = 1200)', () => {
    const rows = [
      ...statementBounds('s1', '2026-01-01', '2026-01-31'),
      tx('2026-01-25', 3500, 'INCOME', { importId: 's1', category: 'SALARY', description: 'ACME' }),
      tx('2026-01-03', 950, 'EXPENSE', { importId: 's1', category: 'HOUSING', description: 'Rent' }),
      tx('2026-01-10', 1349.98, 'EXPENSE', { importId: 's1', category: 'GROCERIES', description: 'Mercadona' }),
    ];
    const values = month(aggregate(rows), '2026-01').values!;
    // 2 anchors of 0.01 bring expenses to exactly 2300.
    expect(values.incomeMinor).toBe(35_000_000);
    expect(values.expensesMinor).toBe(23_000_000);
    expect(values.savingsMinor).toBe(12_000_000);
    expect(values.savingsRate).toBeCloseTo(1200 / 3500, 10);
    expect(values.essentialExpensesMinor).toBe(950_0000 + 1349_9800);
  });

  it('(1) internal transfers change neither income nor expenses', () => {
    const rows = [
      ...statementBounds('rev', '2026-01-01', '2026-01-31'),
      ...statementBounds('mono', '2026-01-01', '2026-01-31'),
      tx('2026-01-10', 500, 'EXPENSE', { importId: 'rev', category: 'TRANSFER', description: 'To Mono' }),
      tx('2026-01-10', 500, 'INCOME', { importId: 'mono', description: 'Transfer from Revolut' }),
    ];
    const values = month(aggregate(rows), '2026-01').values!;
    expect(values.incomeMinor).toBe(0);
    expect(values.consumerExpensesMinor).toBe(4 * 100); // only anchors
    expect(values.byKind.INTERNAL_TRANSFER).toBe(0);
    expect(values.netCashFlowMinor).toBe(-400);
  });

  it('(2) card repayments are not expenses and do not reduce liquidity twice', () => {
    const rows = [
      ...statementBounds('s1', '2026-01-01', '2026-01-31'),
      tx('2026-01-05', 200, 'EXPENSE', { importId: 's1', category: 'SHOPPING', description: 'Zara' }),
      tx('2026-01-28', 200, 'EXPENSE', { importId: 's1', description: 'Credit card repayment' }),
    ];
    const values = month(aggregate(rows), '2026-01').values!;
    expect(values.consumerExpensesMinor).toBe(200_0000 + 200);
    expect(values.netCashFlowMinor).toBe(-(200_0000 + 200));
    expect(values.byKind.CARD_REPAYMENT).toBe(-200_0000);
  });

  it('(3) refunds reduce the purchase category', () => {
    const rows = [
      ...statementBounds('s1', '2026-01-01', '2026-01-31'),
      tx('2026-01-05', 100, 'EXPENSE', { importId: 's1', merchant: 'ZARA', description: 'ZARA', category: 'SHOPPING' }),
      tx('2026-01-09', 40, 'INCOME', { importId: 's1', merchant: 'ZARA', description: 'ZARA refund' }),
    ];
    const values = month(aggregate(rows), '2026-01').values!;
    expect(values.expensesByCategory.SHOPPING).toBe(60_0000);
    expect(values.incomeMinor).toBe(0);
  });

  it('(5) distinguishes missing months from months with zero spending', () => {
    const rows = [
      // Statement s1 covers Jan–Mar but has no spending in February.
      ...statementBounds('s1', '2026-01-01', '2026-03-31'),
      tx('2026-01-15', 50, 'EXPENSE', { importId: 's1' }),
      tx('2026-03-15', 50, 'EXPENSE', { importId: 's1' }),
      // Nothing at all for April; statement s2 covers May.
      ...statementBounds('s2', '2026-05-01', '2026-05-31'),
    ];
    const dataset = aggregate(rows);
    expect(month(dataset, '2026-02')).toMatchObject({ status: 'COMPLETE', coverage: 1 });
    expect(month(dataset, '2026-02').values!.consumerExpensesMinor).toBe(0);
    expect(month(dataset, '2026-04')).toMatchObject({ status: 'MISSING', values: null });
    expect(dataset.warnings.map((w) => w.code)).toContain('MISSING_MONTHS');
  });

  it('(6) marks partial and current months as incomplete', () => {
    const rows = [
      ...statementBounds('s1', '2026-03-12', '2026-05-31'),
      ...statementBounds('s2', '2026-06-01', '2026-06-14'),
    ];
    const dataset = aggregate(rows, '2026-06-15');
    expect(month(dataset, '2026-03')).toMatchObject({ status: 'INCOMPLETE', coverageSource: 'PARTIAL_IMPORT' });
    expect(month(dataset, '2026-04').status).toBe('COMPLETE');
    expect(month(dataset, '2026-06').status).toBe('INCOMPLETE');
    expect(dataset.completeMonths).toEqual(['2026-04', '2026-05']);
    expect(dataset.dataQuality).toBe('INSUFFICIENT');
  });

  it('snaps statement edges within the tolerance to month bounds', () => {
    const rows = statementBounds('s1', '2026-01-03', '2026-02-27');
    const dataset = aggregate(rows, '2026-06-15');
    expect(month(dataset, '2026-01').status).toBe('COMPLETE');
    expect(month(dataset, '2026-02').status).toBe('COMPLETE');
  });

  it('(17) returns a null savings rate for zero income and (18) keeps negative cash flow', () => {
    const rows = [
      ...statementBounds('s1', '2026-01-01', '2026-01-31'),
      tx('2026-01-10', 300, 'EXPENSE', { importId: 's1' }),
    ];
    const values = month(aggregate(rows), '2026-01').values!;
    expect(values.savingsRate).toBeNull();
    expect(values.savingsMinor).toBe(-(300_0000 + 200));
    expect(values.netCashFlowMinor).toBeLessThan(0);
  });

  it('separates financing and investment from savings capacity', () => {
    const rows = [
      ...statementBounds('s1', '2026-01-01', '2026-01-31'),
      tx('2026-01-25', 3000, 'INCOME', { importId: 's1', category: 'SALARY' }),
      tx('2026-01-02', 600, 'EXPENSE', { importId: 's1', description: 'Hipoteca recibo' }),
      tx('2026-01-02', 100, 'EXPENSE', { importId: 's1', description: 'Intereses prestamo' }),
      tx('2026-01-20', 500, 'EXPENSE', { importId: 's1', description: 'DEGIRO deposit' }),
    ];
    const values = month(aggregate(rows), '2026-01').values!;
    expect(values.nonConsumptionExpensesMinor).toBe(100_0000);
    expect(values.savingsMinor).toBe(3000_0000 - 100_0000 - 200);
    expect(values.financingNetMinor).toBe(-600_0000);
    expect(values.investmentNetMinor).toBe(-500_0000);
    expect(values.liquidityAfterFinancingMinor).toBe(values.savingsMinor - 1100_0000);
  });

  it('(33) keeps currencies apart and uses multi-currency statement coverage', () => {
    const rows = [
      ...statementBounds('rev', '2026-01-01', '2026-01-31'),
      tx('2026-01-10', 1000, 'EXPENSE', { importId: 'rev', currency: 'USD' }),
    ];
    const { transactions } = normalizeTransactions(rows, { timezone });
    const usd = aggregateMonthly(transactions, { currency: 'USD', timezone, today: '2026-06-15' });
    const eur = aggregateMonthly(transactions, { currency: 'EUR', timezone, today: '2026-06-15' });
    expect(usd.months[0]).toMatchObject({ status: 'COMPLETE' });
    expect(usd.months[0].values!.consumerExpensesMinor).toBe(1000_0000);
    expect(eur.months[0].values!.consumerExpensesMinor).toBe(200);
  });

  it('splits fixed recurring from variable spending', () => {
    const rows = [
      ...statementBounds('s1', '2026-01-01', '2026-01-31'),
      tx('2026-01-03', 950, 'EXPENSE', { id: 'rent', importId: 's1', category: 'HOUSING' }),
      tx('2026-01-12', 15, 'EXPENSE', { id: 'netflix', importId: 's1', category: 'SUBSCRIPTIONS' }),
    ];
    const recurring = new Map<string, 'FIXED' | 'VARIABLE'>([
      ['rent', 'FIXED'],
      ['netflix', 'VARIABLE'],
    ]);
    const values = month(aggregate(rows, '2026-06-15', recurring), '2026-01').values!;
    expect(values.fixedExpensesMinor).toBe(950_0000);
    expect(values.recurringExpensesMinor).toBe(965_0000);
    expect(values.variableExpensesMinor).toBe(15_0000 + 200);
  });

  it('reports no data explicitly', () => {
    const dataset = aggregate([]);
    expect(dataset.dataQuality).toBe('NONE');
    expect(dataset.months).toEqual([]);
    expect(dataset.warnings[0].code).toBe('NO_DATA');
  });
});
