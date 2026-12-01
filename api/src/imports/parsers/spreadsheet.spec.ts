import { MonobankParser } from './monobank.parser';
import { PrivatParser } from './privat.parser';
import { RevolutParser } from './revolut.parser';
import { parseAmount, parseCurrency } from './spreadsheet';

describe('parseAmount', () => {
  it.each([
    ['-59.00', -59],
    ['-59,00', -59],
    ['−59.00', -59],
    ['1 234,50', 1234.5],
    ['1\u00a0234.50', 1234.5],
    ['1,234.50', 1234.5],
    ['1.234,50', 1234.5],
    ['1,234,567.89', 1234567.89],
    ['€12.50', 12.5],
    ['-$12.50', -12.5],
    ['12.50 EUR', 12.5],
    ['-100,00 грн.', -100],
    ['0.00000001', 0.00000001],
  ])('reads %p as %p', (value, expected) => {
    expect(parseAmount(value)).toBe(expected);
  });

  it.each(['', 'EUR', '—'])('finds no number in %p', (value) => {
    expect(parseAmount(value)).toBeNaN();
  });
});

describe('parseCurrency', () => {
  it.each([
    ['EUR', '12.50', 'EUR'],
    [' eur ', '12.50', 'EUR'],
    ['₴', '12.50', 'UAH'],
    ['EUR', '$12.50', 'EUR'],
    ['', '€12.50', 'EUR'],
    [undefined, '12.50 usd', 'USD'],
    [undefined, '-100,00 грн.', 'UAH'],
    [undefined, '20 zł', 'PLN'],
  ])('reads column %p and amount %p as %p', (column, amount, expected) => {
    expect(parseCurrency(column, amount)).toBe(expected);
  });

  it('finds no currency in a plain number', () => {
    expect(parseCurrency('', '12.50')).toBeNull();
  });
});

describe.each([
  [
    'Revolut',
    new RevolutParser(),
    (amount: string) =>
      'Type,Started Date,Completed Date,Description,Amount,Currency,State\n' +
      `Card Payment,2025-04-03,2025-04-04,Shop,"${amount}",,COMPLETED\n`,
  ],
  [
    'PrivatBank',
    new PrivatParser(),
    (amount: string) =>
      'Date,Description,Amount in card currency,Card currency\n' +
      `14.07.2026 11:15:25,Shop,"${amount}",\n`,
  ],
  [
    'Monobank',
    new MonobankParser(),
    (amount: string) =>
      'Date and time,Description,MCC,Card currency amount\n' +
      `14.07.2026 11:15:25,Shop,5411,"${amount}"\n`,
  ],
])('%s without a currency column value', (_, parser, csv) => {
  it('splits the amount into a number and a currency', async () => {
    expect(await parser.parse(Buffer.from(csv('-1,234.50 EUR')))).toMatchObject(
      [{ amount: 1234.5, currency: 'EUR', type: 'EXPENSE' }],
    );
  });

  it('fails rather than guess the currency', async () => {
    await expect(parser.parse(Buffer.from(csv('-12.50')))).rejects.toThrow(
      'Could not find the currency of "Shop"',
    );
  });
});
