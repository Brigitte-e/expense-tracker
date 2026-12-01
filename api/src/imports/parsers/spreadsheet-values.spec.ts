import { parseAmount, parseDate } from './spreadsheet';

describe('statement values', () => {
  it.each([
    ['(12.50)', -12.5],
    ['12.50-', -12.5],
    ['12.50 DR', -12.5],
    ['−1 234,50 грн.', -1234.5],
    ['1.234.567,89', 1234567.89],
    ['1,234,567', 1234567],
    ['+€3.00', 3],
    ['abc', NaN],
    ['1-2', NaN],
  ])('reads the amount %p', (text, amount) => {
    expect(parseAmount(text)).toBe(amount);
  });

  it.each([
    ['1.2.2026', 2026, 2, 1],
    ['31/01/2026', 2026, 1, 31],
    ['2 лютого 2026 р.', 2026, 2, 2],
    ['Feb 3, 2026', 2026, 2, 3],
  ])('reads the date %p', (text, year, month, day) => {
    expect(parseDate(text)).toEqual(new Date(year, month - 1, day, 12));
  });

  it.each(['31.02.2026', '5', 'Page 1', ''])('rejects the date %p', (text) => {
    expect(parseDate(text)).toBeNull();
  });
});
