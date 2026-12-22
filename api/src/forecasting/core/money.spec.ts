import { fromMinor, minorToCents, parseMinor, roundCents, toMinor } from './money';

describe('money', () => {
  it('parses numeric(19,4) strings exactly', () => {
    expect(parseMinor('123.4500')).toBe(1_234_500);
    expect(parseMinor('0.0001')).toBe(1);
    expect(parseMinor('-7.5')).toBe(-75_000);
    expect(parseMinor('42')).toBe(420_000);
  });

  it('rejects malformed amounts', () => {
    expect(() => parseMinor('12,50')).toThrow();
    expect(() => parseMinor('abc')).toThrow();
  });

  it('sums without floating-point drift', () => {
    const total = Array.from({ length: 10 }, () => parseMinor('0.1000')).reduce(
      (sum, value) => sum + value,
      0,
    );
    expect(fromMinor(total)).toBe(1);
  });

  it('rounds to cents half away from zero', () => {
    expect(roundCents(1.005)).toBe(1.01);
    expect(roundCents(-1.005)).toBe(-1.01);
    expect(minorToCents(12_345)).toBe(1.23);
    expect(toMinor(-2.5)).toBe(-25_000);
  });
});
