import { BadRequestException } from '@nestjs/common';
import { parseTransactionInput } from './parse-transaction-input.pipe';

describe('parseTransactionInput', () => {
  const valid = {
    date: '2026-08-20',
    description: 'Coffee',
    merchant: 'Cafe',
    amount: 3.5,
    type: 'EXPENSE',
    accountId: '33333333-3333-4333-8333-333333333333',
  };

  it('trims text and keeps only known properties', () => {
    expect(
      parseTransactionInput({
        ...valid,
        description: ' Coffee ',
        userId: 'someone-else',
      }),
    ).toEqual(valid);
  });

  it.each([undefined, null, '  '])(
    'accepts merchant %p as none',
    (merchant) => {
      expect(parseTransactionInput({ ...valid, merchant }).merchant).toBeNull();
    },
  );

  it.each([null, 'text', []])('rejects the body %p', (body) => {
    expect(() => parseTransactionInput(body)).toThrow(BadRequestException);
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
    { accountId: 'abc' },
  ])('rejects %p', (change) => {
    expect(() => parseTransactionInput({ ...valid, ...change })).toThrow(
      BadRequestException,
    );
  });
});
