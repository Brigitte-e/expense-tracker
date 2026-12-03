/** Rate conversions. Rates are fractions: 0.03 is 3%. */

/** Monthly rate equivalent to an annual rate: (1 + a)^(1/12) − 1. */
export function annualToMonthly(annualRate: number): number {
  assertRate(annualRate);
  return Math.pow(1 + annualRate, 1 / 12) - 1;
}

/** Annual rate equivalent to a constant monthly rate: (1 + m)^12 − 1. */
export function monthlyToAnnual(monthlyRate: number): number {
  assertRate(monthlyRate);
  return Math.pow(1 + monthlyRate, 12) - 1;
}

/** Growth factor over `months` at a constant annual rate: (1 + a)^(h/12). */
export function growthFactor(annualRate: number, months: number): number {
  assertRate(annualRate);
  return Math.pow(1 + annualRate, months / 12);
}

/** Compounds a sequence of monthly rates into one growth factor. */
export function compoundMonthly(monthlyRates: readonly number[]): number {
  return monthlyRates.reduce((factor, rate) => {
    assertRate(rate);
    return factor * (1 + rate);
  }, 1);
}

function assertRate(rate: number): void {
  if (!Number.isFinite(rate) || rate <= -1) {
    throw new Error(`Invalid rate: ${rate}`);
  }
}
