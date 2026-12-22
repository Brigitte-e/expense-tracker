/**
 * Finds the latest clear change in the level of a monthly series, so models
 * can learn from the months after it rather than from habits that ended.
 *
 * Every split leaving at least `minBefore` months before and `minAfter`
 * after is scored with Welch's t statistic for the difference of the two
 * means. The best split is accepted when that statistic and the relative
 * change are both large; otherwise there is no shift.
 */

export interface LevelShiftOptions {
  /** Months needed before a split. Default 3. */
  minBefore?: number;
  /** Months kept after a split: enough to validate models. Default 6. */
  minAfter?: number;
  /** Minimum |t| of the difference in means. Default 3. */
  minT?: number;
  /** Minimum |after − before| / before. Default 0.15. */
  minRelativeChange?: number;
}

export interface LevelShift {
  /** Index of the first observation after the shift. */
  index: number;
  meanBefore: number;
  meanAfter: number;
  /** (after − before) / before. */
  relativeChange: number;
  t: number;
}

const mean = (values: readonly number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;

function variance(values: readonly number[]): number {
  if (values.length < 2) return 0;
  const average = mean(values);
  return values.reduce((sum, value) => sum + (value - average) ** 2, 0) / (values.length - 1);
}

export function detectLevelShift(values: readonly number[], options: LevelShiftOptions = {}): LevelShift | null {
  const minBefore = options.minBefore ?? 3;
  const minAfter = options.minAfter ?? 6;
  const minT = options.minT ?? 3;
  const minRelative = options.minRelativeChange ?? 0.15;

  let best: LevelShift | null = null;
  for (let index = minBefore; index <= values.length - minAfter; index += 1) {
    const before = values.slice(0, index);
    const after = values.slice(index);
    const meanBefore = mean(before);
    const meanAfter = mean(after);
    const spread = Math.sqrt(variance(before) / before.length + variance(after) / after.length);
    const difference = meanAfter - meanBefore;
    // Flat segments (zero spread) differ by any amount they differ by.
    const t = spread > 0 ? difference / spread : difference === 0 ? 0 : Math.sign(difference) * Infinity;
    if (!best || Math.abs(t) > Math.abs(best.t)) {
      best = {
        index,
        meanBefore,
        meanAfter,
        relativeChange: meanBefore !== 0 ? difference / Math.abs(meanBefore) : Infinity,
        t,
      };
    }
  }
  if (!best || Math.abs(best.t) < minT || Math.abs(best.relativeChange) < minRelative) return null;
  return best;
}
