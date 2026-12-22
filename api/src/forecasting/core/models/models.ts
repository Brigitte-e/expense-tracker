/**
 * Statistical forecasting models for regular monthly series.
 *
 * Every model is a pure, deterministic function of its training data: fitting
 * uses only the observations it is given, so rolling-origin validation cannot
 * leak future information. Smoothing parameters are chosen by minimising the
 * in-sample one-step-ahead squared error on the training data only.
 */

export type ModelFamily = 'BASELINE' | 'AVERAGE' | 'SMOOTHING' | 'TREND' | 'SEASONAL' | 'INTERMITTENT';

export interface FittedModel {
  /** Point forecasts for steps 1..horizon after the last observation. */
  forecast(horizon: number): number[];
  /** Fitted parameters, for inspection and persistence. */
  params: Record<string, number>;
}

export interface ForecastModel {
  id: string;
  label: string;
  family: ModelFamily;
  /** Lower is simpler; used to prefer simple models on near-ties. */
  complexity: number;
  /** Observations needed to fit. */
  minObservations: number;
  fit(values: readonly number[]): FittedModel;
}

function assertFit(values: readonly number[], model: ForecastModel): void {
  if (values.length < model.minObservations) {
    throw new Error(`${model.id} needs at least ${model.minObservations} observations, got ${values.length}`);
  }
  if (values.some((value) => !Number.isFinite(value))) {
    throw new Error(`${model.id}: observations must be finite numbers`);
  }
}

const constant = (value: number, params: Record<string, number> = {}): FittedModel => ({
  forecast: (horizon) => Array.from({ length: horizon }, () => value),
  params,
});

const mean = (values: readonly number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;

/** 9.1 Naive: the last observation. The mandatory baseline. */
export const naive: ForecastModel = {
  id: 'naive',
  label: 'naive (last month)',
  family: 'BASELINE',
  complexity: 0,
  minObservations: 1,
  fit(values) {
    assertFit(values, this);
    return constant(values[values.length - 1]);
  },
};

/** 9.2 Historical mean of all observations. */
export const historicalMean: ForecastModel = {
  id: 'mean',
  label: 'historical mean',
  family: 'AVERAGE',
  complexity: 1,
  minObservations: 1,
  fit(values) {
    assertFit(values, this);
    return constant(mean(values), { observations: values.length });
  },
};

/** 9.3 Moving average of the last `window` observations. */
export function movingAverage(window: number): ForecastModel {
  return {
    id: `ma${window}`,
    label: `${window}-month moving average`,
    family: 'AVERAGE',
    complexity: 1,
    minObservations: window,
    fit(values) {
      assertFit(values, this);
      return constant(mean(values.slice(-window)), { window });
    },
  };
}

/** 9.4 Weighted moving average with linear weights 1..window (newest heaviest). */
export function weightedMovingAverage(window: number): ForecastModel {
  return {
    id: `wma${window}`,
    label: `${window}-month weighted moving average`,
    family: 'AVERAGE',
    complexity: 2,
    minObservations: window,
    fit(values) {
      assertFit(values, this);
      const recent = values.slice(-window);
      let numerator = 0;
      let denominator = 0;
      recent.forEach((value, index) => {
        numerator += (index + 1) * value;
        denominator += index + 1;
      });
      return constant(numerator / denominator, { window });
    },
  };
}

const ALPHA_GRID = Array.from({ length: 19 }, (_, index) => Math.round((index + 1) * 5) / 100);

/** One-step SES errors for a given alpha; the level starts at the first value. */
function sesState(values: readonly number[], alpha: number): { level: number; sse: number } {
  let level = values[0];
  let sse = 0;
  for (let index = 1; index < values.length; index += 1) {
    const error = values[index] - level;
    sse += error * error;
    level = alpha * values[index] + (1 - alpha) * level;
  }
  return { level, sse };
}

/**
 * 9.5 Simple exponential smoothing:
 *   level(t) = α·y(t) + (1 − α)·level(t − 1),  forecast(t + h) = level(t).
 * α is chosen from 0.05…0.95 by in-sample one-step SSE (or fixed if given).
 */
export function simpleExponentialSmoothing(fixedAlpha?: number): ForecastModel {
  return {
    id: fixedAlpha === undefined ? 'ses' : `ses_a${fixedAlpha}`,
    label: 'exponential smoothing',
    family: 'SMOOTHING',
    complexity: 2,
    minObservations: 3,
    fit(values) {
      assertFit(values, this);
      const grid = fixedAlpha === undefined ? ALPHA_GRID : [fixedAlpha];
      let best = { alpha: grid[0], ...sesState(values, grid[0]) };
      for (const alpha of grid.slice(1)) {
        const state = sesState(values, alpha);
        if (state.sse < best.sse - 1e-9) best = { alpha, ...state };
      }
      return constant(best.level, { alpha: best.alpha });
    },
  };
}

function holtState(values: readonly number[], alpha: number, beta: number, phi: number) {
  let level = values[0];
  let trend = values[1] - values[0];
  let sse = 0;
  for (let index = 1; index < values.length; index += 1) {
    const prediction = level + phi * trend;
    const error = values[index] - prediction;
    sse += error * error;
    const previousLevel = level;
    level = alpha * values[index] + (1 - alpha) * (previousLevel + phi * trend);
    trend = beta * (level - previousLevel) + (1 - beta) * phi * trend;
  }
  return { level, trend, sse };
}

/**
 * 9.6 Holt's linear trend with damping (φ < 1 by default):
 *   level(t) = α·y(t) + (1 − α)(level(t−1) + φ·trend(t−1))
 *   trend(t) = β(level(t) − level(t−1)) + (1 − β)·φ·trend(t−1)
 *   forecast(t + h) = level(t) + (φ + φ² + … + φ^h)·trend(t)
 * φ = 1 gives the undamped trend. Parameters are grid-searched in-sample.
 */
export function dampedHolt(phis: readonly number[] = [0.8, 0.9, 0.98]): ForecastModel {
  return {
    id: phis.length === 1 && phis[0] === 1 ? 'holt' : 'holt_damped',
    label: phis.length === 1 && phis[0] === 1 ? 'Holt linear trend' : 'damped Holt trend',
    family: 'TREND',
    complexity: 4,
    minObservations: 6,
    fit(values) {
      assertFit(values, this);
      let best: { alpha: number; beta: number; phi: number; level: number; trend: number; sse: number } | null = null;
      for (const alpha of [0.1, 0.2, 0.3, 0.5, 0.7, 0.9]) {
        for (const beta of [0.05, 0.1, 0.2, 0.3]) {
          for (const phi of phis) {
            const state = holtState(values, alpha, beta, phi);
            if (!best || state.sse < best.sse - 1e-9) best = { alpha, beta, phi, ...state };
          }
        }
      }
      const { alpha, beta, phi, level, trend } = best!;
      return {
        params: { alpha, beta, phi },
        forecast: (horizon) => {
          const result: number[] = [];
          let damping = 0;
          for (let step = 1; step <= horizon; step += 1) {
            damping += phi ** step;
            result.push(level + damping * trend);
          }
          return result;
        },
      };
    },
  };
}

/** 9.7 Seasonal naive: the value 12 months earlier, repeating the last year. */
export const seasonalNaive: ForecastModel = {
  id: 'seasonal_naive',
  label: 'seasonal naive (same month last year)',
  family: 'SEASONAL',
  complexity: 3,
  minObservations: 12,
  fit(values) {
    assertFit(values, this);
    const lastYear = values.slice(-12);
    return {
      params: { season: 12 },
      forecast: (horizon) => Array.from({ length: horizon }, (_, step) => lastYear[step % 12]),
    };
  },
};

/**
 * 9.8 Intermittent spending as frequency × size:
 *   expected = P(spend in a month) × mean amount when spending happens,
 * over the last `window` months.
 */
export function intermittentRate(window = 12): ForecastModel {
  return {
    id: 'intermittent',
    label: 'event frequency × typical amount',
    family: 'INTERMITTENT',
    complexity: 2,
    minObservations: 6,
    fit(values) {
      assertFit(values, this);
      const recent = values.slice(-window);
      const events = recent.filter((value) => value > 0);
      const probability = events.length / recent.length;
      const size = events.length ? mean(events) : 0;
      return constant(probability * size, { probability, size, window: recent.length });
    },
  };
}

/**
 * Croston's method with the Syntetos–Boylan bias correction (SBA):
 * smooths non-zero sizes z and inter-event intervals p separately;
 * forecast = (1 − α/2)·z/p.
 */
export function croston(alpha = 0.1): ForecastModel {
  return {
    id: 'croston_sba',
    label: "Croston's intermittent-demand method",
    family: 'INTERMITTENT',
    complexity: 3,
    minObservations: 6,
    fit(values) {
      assertFit(values, this);
      let size: number | null = null;
      let interval: number | null = null;
      let sinceLast = 1;
      for (const value of values) {
        if (value > 0) {
          size = size === null ? value : alpha * value + (1 - alpha) * size;
          interval = interval === null ? sinceLast : alpha * sinceLast + (1 - alpha) * interval;
          sinceLast = 1;
        } else {
          sinceLast += 1;
        }
      }
      const forecast = size === null || interval === null ? 0 : ((1 - alpha / 2) * size) / interval;
      return constant(forecast, { alpha, size: size ?? 0, interval: interval ?? 0 });
    },
  };
}
