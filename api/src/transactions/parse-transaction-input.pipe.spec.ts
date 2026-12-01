import { BadRequestException } from '@nestjs/common';
import {
  parseCreateTransaction,
  parseUpdateTransaction,
} from './parse-transaction-input.pipe';

describe('parseUpdateTransaction', () => {
  const valid = {
    date: '2026-08-20',
    description: 'Coffee',
    merchant: 'Cafe',
    amount: 3.5,
    type: 'EXPENSE',
    currency: 'EUR',
  };

  it('trims text and keeps only known properties', () => {
    expect(
      parseUpdateTransaction({
        ...valid,
        description: ' Coffee ',
        userId: 'someone-else',
      }),
    ).toEqual(valid);
  });

  it.each([undefined, null, '  '])(
    'accepts merchant %p as none',
    (merchant) => {
      expect(
        parseUpdateTransaction({ ...valid, merchant }).merchant,
      ).toBeNull();
    },
  );

  it.each([null, '22222222-2222-4222-8222-222222222222'])(
    'accepts the category %p',
    (categoryId) => {
      expect(parseUpdateTransaction({ ...valid, categoryId })).toEqual({
        ...valid,
        categoryId,
      });
    },
  );

  it.each([null, 'text', []])('rejects the body %p', (body) => {
    expect(() => parseUpdateTransaction(body)).toThrow(BadRequestException);
  });

  it.each([
    { description: ' ' },
    { description: 'a\0b' },
    { merchant: 5 },
    { date: '2026-02-30' },
    { date: undefined },
    { amount: 0 },
    { amount: -1 },
    { amount: 0.00001 },
    { amount: 1e15 },
    { amount: Infinity },
    { amount: '3.5' },
    { type: 'OTHER' },
    { categoryId: 'OTHER' },
    { categoryId: '' },
    { categoryId: 5 },
    { currency: 'eur' },
    { currency: 'ABC' },
  ])('rejects %p', (change) => {
    expect(() => parseUpdateTransaction({ ...valid, ...change })).toThrow(
      BadRequestException,
    );
  });
});

describe('parseCreateTransaction', () => {
  const valid = {
    date: '2026-08-20',
    description: 'Coffee',
    merchant: null,
    amount: 3.5,
    type: 'EXPENSE',
    currency: 'EUR',
  };

  it('takes a currency and ignores an account', () => {
    expect(
      parseCreateTransaction({
        ...valid,
        accountId: '33333333-3333-4333-8333-333333333333',
      }),
    ).toEqual(valid);
  });

  it.each([undefined, null, '', 'eur', 'ABC', 5])(
    'rejects the currency %p',
    (currency) => {
      expect(() => parseCreateTransaction({ ...valid, currency })).toThrow(
        BadRequestException,
      );
    },
  );
});
