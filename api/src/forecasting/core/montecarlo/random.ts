/** A uniform random number generator on [0, 1). */
export type Random = () => number;

/**
 * mulberry32: a small, fast 32-bit PRNG. The same seed always produces the
 * same sequence, on every platform, so simulations are reproducible.
 */
export function mulberry32(seed: number): Random {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

/** A uniform integer in [0, n). */
export function randomIndex(random: Random, n: number): number {
  return Math.min(n - 1, Math.floor(random() * n));
}

/** A 32-bit seed derived from a hex digest (e.g. a run fingerprint). */
export function seedFromHex(hex: string): number {
  const parsed = Number.parseInt(hex.slice(0, 8), 16);
  // 31 bits, so the seed fits a signed 32-bit integer column.
  return Number.isFinite(parsed) ? parsed & 0x7fffffff : 0;
}
