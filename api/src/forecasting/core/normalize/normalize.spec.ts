import { tx } from '../testing/fixtures';
import { classifyTransaction, merchantKeyOf, normalizeText } from './classify';
import { normalizeTransactions } from './normalize';
import type { RawTransaction, TransactionKind } from './types';

const options = { timezone: 'Europe/Madrid' };

function kinds(rows: RawTransaction[], overrides?: Map<string, TransactionKind>) {
  const { transactions } = normalizeTransactions(rows, { ...options, overrides });
  return Object.fromEntries(transactions.map((row) => [row.id, row.kind]));
}

describe('classifyTransaction', () => {
  const base = { merchant: null, category: 'OTHER' } as const;

  it.each<[string, 'INCOME' | 'EXPENSE', TransactionKind]>([
    ['Exchanged to EUR', 'EXPENSE', 'FX_EXCHANGE'],
    ['ATM withdrawal Calle Mayor', 'EXPENSE', 'CASH_WITHDRAWAL'],
    ['Retirada de efectivo cajero', 'EXPENSE', 'CASH_WITHDRAWAL'],
    ['Зняття готівки банкомат', 'EXPENSE', 'CASH_WITHDRAWAL'],
    ['Monthly account fee', 'EXPENSE', 'BANK_FEE'],
    ['Комісія за переказ', 'EXPENSE', 'BANK_FEE'],
    ['Refund from Zara', 'INCOME', 'REFUND'],
    ['Повернення коштів', 'INCOME', 'REFUND'],
    ['Nómina Diciembre ACME SL', 'INCOME', 'SALARY'],
    ['DEGIRO deposit', 'EXPENSE', 'INVESTMENT'],
    ['Hipoteca recibo', 'EXPENSE', 'LOAN_PRINCIPAL'],
    ['Intereses prestamo', 'EXPENSE', 'LOAN_INTEREST'],
    ['AEAT modelo 130', 'EXPENSE', 'TAX'],
    ['Credit card repayment', 'EXPENSE', 'CARD_REPAYMENT'],
    ['To pocket EUR Savings', 'EXPENSE', 'INTERNAL_TRANSFER'],
    ['Cancellation Bolt', 'INCOME', 'REFUND'],
    ['From UAH account', 'INCOME', 'INTERNAL_TRANSFER'],
    ['Mercadona', 'EXPENSE', 'CONSUMPTION'],
    ['Interest earned', 'INCOME', 'INCOME_OTHER'],
  ])('classifies %p (%s) as %s', (description, type, expected) => {
    expect(classifyTransaction({ ...base, description, type }).kind).toBe(expected);
  });

  it('matches whole words only ("coffee" is not a fee)', () => {
    expect(
      classifyTransaction({ ...base, description: 'COFFEE SHOP', type: 'EXPENSE' }).kind,
    ).toBe('CONSUMPTION');
  });

  it('uses the TRANSFER and SALARY categories', () => {
    expect(
      classifyTransaction({ ...base, description: 'Anna', type: 'EXPENSE', category: 'TRANSFER' })
        .kind,
    ).toBe('INTERNAL_TRANSFER');
    expect(
      classifyTransaction({ ...base, description: 'ACME', type: 'INCOME', category: 'SALARY' })
        .kind,
    ).toBe('SALARY');
  });

  it('keeps imported fee rows as bank fees whatever their merchant text', () => {
    expect(
      classifyTransaction({
        ...base,
        description: 'Revolut fee: Transfer to Anna',
        type: 'EXPENSE',
        category: 'TRANSFER',
      }).kind,
    ).toBe('BANK_FEE');
  });

  it('lets a user override win over every rule', () => {
    const result = classifyTransaction(
      { ...base, description: 'Transfer to landlord', type: 'EXPENSE', category: 'TRANSFER' },
      'CONSUMPTION',
    );
    expect(result).toEqual({ kind: 'CONSUMPTION', source: 'OVERRIDE' });
  });

  it('keeps Cyrillic letters intact while stripping Latin accents', () => {
    expect(normalizeText('Nómina Й Ї')).toBe('NOMINA Й Ї');
    expect(merchantKeyOf(null, 'AMAZON*MK12AB3 Luxembourg')).toBe('AMAZON MK AB LUXEMBOURG');
  });
});

describe('normalizeTransactions', () => {
  it('(1) pairs internal transfers so they are neither income nor expense', () => {
    const out = tx('2026-03-10', 500, 'EXPENSE', {
      id: 'out',
      importId: 'revolut',
      description: 'Transfer to Monobank',
      category: 'TRANSFER',
    });
    const into = tx('2026-03-11', 500, 'INCOME', {
      id: 'in',
      importId: 'mono',
      description: 'Top-up from Revolut',
    });
    const { transactions, stats } = normalizeTransactions([out, into], options);
    expect(stats.transferPairs).toBe(1);
    expect(transactions.map((row) => [row.id, row.kind, row.flowClass, row.transferRef])).toEqual([
      ['out', 'INTERNAL_TRANSFER', 'INTERNAL', 'in'],
      ['in', 'INTERNAL_TRANSFER', 'INTERNAL', 'out'],
    ]);
  });

  it('does not pair two legs from the same statement or with no transfer signal', () => {
    const rows = [
      tx('2026-03-10', 20, 'EXPENSE', { id: 'a', importId: 'x', description: 'Shop' }),
      tx('2026-03-10', 20, 'INCOME', { id: 'b', importId: 'y', description: 'Payment received' }),
      tx('2026-03-10', 30, 'EXPENSE', { id: 'c', importId: 'x', description: 'Transfer out' }),
      tx('2026-03-10', 30, 'INCOME', { id: 'd', importId: 'x', description: 'Transfer in' }),
    ];
    const result = kinds(rows);
    expect(result.a).toBe('CONSUMPTION');
    expect(result.b).toBe('INCOME_OTHER');
    expect(result.c).toBe('CONSUMPTION');
    expect(result.d).toBe('INCOME_OTHER');
  });

  it('(3) matches a refund to the purchase and reduces that category', () => {
    const purchase = tx('2026-02-01', 80, 'EXPENSE', {
      id: 'buy',
      merchant: 'ZARA ESPANA',
      description: 'ZARA ESPANA',
      category: 'SHOPPING',
    });
    const refund = tx('2026-02-10', 30, 'INCOME', {
      id: 'refund',
      merchant: 'ZARA ESPANA',
      description: 'ZARA ESPANA',
      category: 'OTHER',
    });
    const { transactions, stats } = normalizeTransactions([purchase, refund], options);
    const matched = transactions.find((row) => row.id === 'refund');
    expect(stats.refundsMatched).toBe(1);
    expect(matched).toMatchObject({
      kind: 'REFUND',
      flowClass: 'CONSUMPTION',
      category: 'SHOPPING',
      refundOf: 'buy',
      classificationSource: 'REFUND_MATCH',
    });
  });

  it('does not refund more than the purchase amount', () => {
    const rows = [
      tx('2026-02-01', 10, 'EXPENSE', { id: 'buy', merchant: 'SHOP ABC', category: 'SHOPPING' }),
      tx('2026-02-02', 25, 'INCOME', { id: 'in', merchant: 'SHOP ABC' }),
    ];
    expect(kinds(rows).in).toBe('INCOME_OTHER');
  });

  it('(4) flags the same row imported from two statements as a duplicate', () => {
    const first = tx('2026-01-05', 12.5, 'EXPENSE', { id: 'a-first', importId: 'a', description: 'LIDL' });
    const again = tx('2026-01-05', 12.5, 'EXPENSE', { id: 'b-again', importId: 'b', description: 'Lidl' });
    const sameFile = tx('2026-01-05', 12.5, 'EXPENSE', { id: 'c-same', importId: 'a', description: 'LIDL' });
    const { transactions, stats } = normalizeTransactions([first, again, sameFile], options);
    expect(stats.duplicates).toBe(1);
    expect(transactions.find((row) => row.id === 'b-again')?.duplicateOf).toBe('a-first');
    expect(transactions.find((row) => row.id === 'c-same')?.duplicateOf).toBeNull();
  });

  it('(34) does not classify investment purchases as consumption', () => {
    const rows = [tx('2026-01-05', 1000, 'EXPENSE', { id: 'inv', description: 'Trading 212 top up' })];
    const { transactions } = normalizeTransactions(rows, options);
    expect(transactions[0]).toMatchObject({ kind: 'INVESTMENT', flowClass: 'INVESTMENT' });
  });

  it('never mutates its input and is deterministic', () => {
    const rows = [
      tx('2026-01-05', 10, 'EXPENSE', { id: 'b' }),
      tx('2026-01-05', 10, 'EXPENSE', { id: 'a' }),
    ];
    const snapshot = JSON.stringify(rows);
    const first = normalizeTransactions(rows, options);
    const second = normalizeTransactions([...rows].reverse(), options);
    expect(JSON.stringify(rows)).toBe(snapshot);
    expect(first).toEqual(second);
  });

  it('computes signed minor units and local months', () => {
    const rows = [tx('2026-01-31', '19.9900', 'EXPENSE', { date: '2026-01-31T23:30:00.000Z' })];
    const [row] = normalizeTransactions(rows, options).transactions;
    expect(row).toMatchObject({ amountMinor: 199_900, signedMinor: -199_900, month: '2026-02' });
  });
});
