/**
 * Exact money arithmetic for accounting sums.
 *
 * Amounts are stored as `numeric(19,4)` strings. They are parsed into integer
 * "minor units" at scale 4 (1 unit = 0.0001), so sums of real-world personal
 * amounts stay exact in a JS number (safe up to ~9×10¹¹ in currency units).
 * Statistical model outputs are floats; they are rounded to cents only when
 * leaving the core (see `roundCents`).
 */

export const MINOR_SCALE = 10_000;

/** Integer amount in 1/10 000 of a currency unit. */
export type Minor = number;

const DECIMAL = /^([+-])?(\d+)(?:\.(\d{1,4})\d*)?$/;

/** Parses a decimal string such as `"123.4500"` exactly into minor units. */
export function parseMinor(value: string): Minor {
  const match = DECIMAL.exec(value.trim());
  if (!match) {
    throw new Error(`Invalid decimal amount: ${value}`);
  }
  const [, sign, whole, fraction = ''] = match;
  const units =
    Number(whole) * MINOR_SCALE + Number(fraction.padEnd(4, '0') || '0');
  if (!Number.isSafeInteger(units)) {
    throw new Error('Amount is too large for exact arithmetic');
  }
  return sign === '-' ? -units : units;
}

/** Converts a float currency amount to minor units (rounded half away from zero). */
export function toMinor(amount: number): Minor {
  const scaled = amount * MINOR_SCALE;
  return Math.sign(scaled) * Math.round(Math.abs(scaled));
}

export function fromMinor(minor: Minor): number {
  return minor / MINOR_SCALE;
}

/** Rounds a currency amount to cents, half away from zero. */
export function roundCents(amount: number): number {
  const cents = Math.round(Math.abs(amount) * 100 + 1e-9) / 100;
  return amount < 0 ? -cents : cents;
}

/** Minor units to a cent-rounded currency amount, for responses. */
export function minorToCents(minor: Minor): number {
  return roundCents(fromMinor(minor));
}

/** Rounds a rate (fraction) to a stable number of decimals for output. */
export function roundRate(rate: number, decimals = 6): number {
  const factor = 10 ** decimals;
  return Math.round(rate * factor) / factor;
}
