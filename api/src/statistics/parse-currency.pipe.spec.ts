import { BadRequestException } from '@nestjs/common';
import { ParseOptionalCurrencyPipe } from './parse-currency.pipe';

describe('ParseOptionalCurrencyPipe', () => {
  const pipe = new ParseOptionalCurrencyPipe();

  it('passes a 3-letter uppercase code through', () => {
    expect(pipe.transform('UAH')).toBe('UAH');
  });

  it('treats a missing or empty value as no currency', () => {
    expect(pipe.transform(undefined)).toBeUndefined();
    expect(pipe.transform('')).toBeUndefined();
  });

  it.each(['uah', 'EURO', 'US', '12$', ['UAH', 'EUR']])(
    'rejects %p',
    (value) => {
      expect(() => pipe.transform(value)).toThrow(BadRequestException);
    },
  );
});
