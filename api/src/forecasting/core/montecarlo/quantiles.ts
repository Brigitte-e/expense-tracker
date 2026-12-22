/** Percentiles reported for every simulated quantity. */
export const PERCENTILES = [5, 10, 25, 50, 75, 90, 95] as const;

export interface Quantiles {
  p5: number;
  p10: number;
  p25: number;
  p50: number;
  p75: number;
  p90: number;
  p95: number;
  mean: number;
}

/**
 * The p-th quantile (0–1) of ascending `sorted` values, interpolating
 * linearly between order statistics (Hyndman–Fan type 7, as in R and NumPy).
 */
export function quantileSorted(sorted: ArrayLike<number>, p: number): number {
  const n = sorted.length;
  if (n === 0) return Number.NaN;
  if (n === 1) return sorted[0];
  const position = (n - 1) * Math.min(1, Math.max(0, p));
  const lower = Math.floor(position);
  const upper = Math.min(n - 1, lower + 1);
  return sorted[lower] + (sorted[upper] - sorted[lower]) * (position - lower);
}

/** All reported percentiles and the mean. `values` is sorted in place. */
export function summarizeSample(values: Float64Array): Quantiles {
  values.sort();
  let sum = 0;
  for (let i = 0; i < values.length; i += 1) sum += values[i];
  return {
    p5: quantileSorted(values, 0.05),
    p10: quantileSorted(values, 0.1),
    p25: quantileSorted(values, 0.25),
    p50: quantileSorted(values, 0.5),
    p75: quantileSorted(values, 0.75),
    p90: quantileSorted(values, 0.9),
    p95: quantileSorted(values, 0.95),
    mean: values.length ? sum / values.length : Number.NaN,
  };
}
