import { detectBank } from './resolve-parser';

describe('detectBank', () => {
  it.each([
    [
      'REVOLUT',
      'Type,Started Date,Completed Date,Description,Amount,Currency,State',
    ],
    ['MONOBANK', 'Date and time,Description,MCC,Card currency amount (UAH)'],
    ['PRIVAT', 'Date,Description,Amount in card currency,Card currency'],
    [null, 'not a statement'],
  ])('detects %p', (bank, header) => {
    expect(detectBank([['Title'], header.split(',')])).toBe(bank);
  });
});
