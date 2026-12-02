import {
  croston,
  dampedHolt,
  historicalMean,
  intermittentRate,
  movingAverage,
  naive,
  seasonalNaive,
  simpleExponentialSmoothing,
  weightedMovingAverage,
  type ForecastModel,
} from '../models/models';

export interface ErrorMetrics {
  /** Number of validation forecasts. */
  count: number;
  /** Mean absolute error. */
  mae: number;
  /** Root mean squared error. */
  rmse: number;
  /** Σ|error| / Σ|actual|, or null when actuals sum to zero. */
  wape: number | null;
  /** Mean of (predicted − actual): positive means over-forecasting. */
  bias: number;
}

export interface ValidationPoint {
  /** Index of the forecast origin: the model saw values[0..origin). */
  origin: number;
  horizon: number;
  predicted: number;
  actual: number;
}

export function metrics(points: readonly ValidationPoint[]): ErrorMetrics | null {
  if (points.length === 0) return null;
  let absolute = 0;
  let squared = 0;
  let actualSum = 0;
  let bias = 0;
  for (const point of points) {
    const error = point.predicted - point.actual;
    absolute += Math.abs(error);
    squared += error * error;
    actualSum += Math.abs(point.actual);
    bias += error;
  }
  return {
    count: points.length,
    mae: absolute / points.length,
    rmse: Math.sqrt(squared / points.length),
    wape: actualSum > 0 ? absolute / actualSum : null,
    bias: bias / points.length,
  };
}

/**
 * Rolling-origin evaluation: for each origin o from `firstOrigin`, fit on
 * values[0..o) only, predict `horizon` steps ahead, and compare with the
 * observation at o + horizon − 1. The fitted model never sees that value
 * or anything after it.
 */
export function rollingOrigin(
  values: readonly number[],
  model: ForecastModel,
  options: { firstOrigin: number; horizon?: number; clampAtZero?: boolean },
): ValidationPoint[] {
  const horizon = options.horizon ?? 1;
  const points: ValidationPoint[] = [];
  for (let origin = Math.max(options.firstOrigin, model.minObservations); origin + horizon - 1 < values.length; origin += 1) {
    const training = values.slice(0, origin);
    const forecast = model.fit(training).forecast(horizon);
    let predicted = forecast[horizon - 1];
    if (options.clampAtZero) predicted = Math.max(0, predicted);
    points.push({ origin, horizon, predicted, actual: values[origin + horizon - 1] });
  }
  return points;
}

/** Minimum complete months for each model, as configurable guidelines. */
export interface EligibilityRules {
  movingAverage: number;
  smoothing: number;
  trend: number;
  /** Seasonal models need two full years so the pattern is seen twice. */
  seasonal: number;
  /** Validation forecasts needed before validation results are trusted. */
  minValidationPoints: number;
  /** Relative MAE margin within which the simpler model wins. */
  simplicityTolerance: number;
  /**
   * Share of zero months from which a series counts as intermittent. Such
   * series are forecast with averages or intermittent models only: MAE would
   * otherwise favour models that repeat the last month (often a spike).
   */
  intermittentZeroShare: number;
}

export const DEFAULT_ELIGIBILITY: EligibilityRules = {
  movingAverage: 3,
  smoothing: 6,
  trend: 12,
  seasonal: 24,
  minValidationPoints: 3,
  simplicityTolerance: 0.05,
  intermittentZeroShare: 0.3,
};

export function isIntermittent(values: readonly number[], rules: EligibilityRules = DEFAULT_ELIGIBILITY): boolean {
  if (values.length < rules.smoothing) return false;
  const zeros = values.filter((value) => Math.abs(value) < 1).length;
  return zeros / values.length >= rules.intermittentZeroShare;
}

/** Candidate models for a series of `n` observations (brief Step 10 thresholds). */
export function eligibleModels(n: number, rules: EligibilityRules = DEFAULT_ELIGIBILITY): ForecastModel[] {
  const models: ForecastModel[] = [];
  if (n >= 1) models.push(naive, historicalMean);
  if (n >= rules.movingAverage) models.push(movingAverage(3));
  if (n >= rules.smoothing) {
    models.push(movingAverage(6), weightedMovingAverage(6), simpleExponentialSmoothing(), intermittentRate(), croston());
  }
  if (n >= rules.trend) models.push(movingAverage(12), dampedHolt());
  if (n >= rules.seasonal) models.push(seasonalNaive);
  return models;
}

export interface ModelEvaluation {
  modelId: string;
  label: string;
  complexity: number;
  validation: ErrorMetrics | null;
  /** Three-month-ahead errors, when the series is long enough. */
  validation3: ErrorMetrics | null;
}

export interface Selection {
  model: ForecastModel;
  params: Record<string, number>;
  /** Point forecasts for steps 1..horizon, fitted on all observations. */
  forecast: number[];
  evaluations: ModelEvaluation[];
  selected: ModelEvaluation;
  /** Index of the first validation origin shared by all candidates. */
  validationStart: number | null;
  reason: string;
  /** True when too few validation points existed and a fallback was used. */
  fallback: boolean;
  /** True when the series has many zero months (see isIntermittent). */
  intermittent: boolean;
  /**
   * Out-of-sample one-month-ahead errors of the selected model (actual −
   * predicted), by the index of the month predicted. Empty when the model
   * could not be validated. Used to resample uncertainty (Monte Carlo).
   */
  residuals: { index: number; error: number }[];
}

/**
 * Picks a model for one series: evaluates every eligible candidate on the same
 * rolling origins (one step ahead), chooses the lowest MAE, and prefers the
 * simplest candidate whose MAE is within `simplicityTolerance` of the best.
 * With too little history for validation, the historical mean is used.
 */
export function selectModel(
  values: readonly number[],
  horizon: number,
  options: { rules?: EligibilityRules; clampAtZero?: boolean } = {},
): Selection {
  const rules = options.rules ?? DEFAULT_ELIGIBILITY;
  const clamp = (forecast: number[]) => (options.clampAtZero ? forecast.map((value) => Math.max(0, value)) : forecast);
  let candidates = eligibleModels(values.length, rules);
  if (candidates.length === 0) {
    throw new Error('No observations to forecast from');
  }

  // A common origin keeps the comparison fair: every candidate is scored on
  // the same months (at least 3 training months). When the most demanding
  // candidates leave too few validation months, they are dropped first.
  const originFor = (models: readonly ForecastModel[]) =>
    Math.max(3, ...models.map((model) => model.minObservations));
  while (
    candidates.length > 1 &&
    values.length - originFor(candidates) < rules.minValidationPoints
  ) {
    const most = Math.max(...candidates.map((model) => model.minObservations));
    const reduced = candidates.filter((model) => model.minObservations < most);
    if (reduced.length === 0) break;
    candidates = reduced;
  }
  const firstOrigin = originFor(candidates);
  const pointsById = new Map<string, ValidationPoint[]>();
  const evaluations: ModelEvaluation[] = candidates.map((model) => {
    const points = rollingOrigin(values, model, { firstOrigin, clampAtZero: options.clampAtZero });
    pointsById.set(model.id, points);
    const points3 =
      values.length - firstOrigin >= 6
        ? rollingOrigin(values, model, { firstOrigin, horizon: 3, clampAtZero: options.clampAtZero })
        : [];
    return {
      modelId: model.id,
      label: model.label,
      complexity: model.complexity,
      validation: metrics(points),
      validation3: metrics(points3),
    };
  });

  const intermittent = isIntermittent(values, rules);
  const residualsOf = (modelId: string) =>
    (pointsById.get(modelId) ?? []).map((point) => ({ index: point.origin, error: point.actual - point.predicted }));
  const selectable = (modelId: string) => {
    if (!intermittent) return true;
    const family = candidates.find((model) => model.id === modelId)?.family;
    return family === 'AVERAGE' || family === 'INTERMITTENT';
  };
  const validated = evaluations.filter(
    (evaluation) =>
      evaluation.validation &&
      evaluation.validation.count >= rules.minValidationPoints &&
      selectable(evaluation.modelId),
  );

  if (validated.length === 0) {
    const fitted = historicalMean.fit(values.slice(-12));
    const selected = evaluations.find((evaluation) => evaluation.modelId === 'mean') ?? {
      modelId: 'mean',
      label: historicalMean.label,
      complexity: historicalMean.complexity,
      validation: null,
      validation3: null,
    };
    return {
      model: historicalMean,
      params: { ...fitted.params },
      forecast: clamp(fitted.forecast(horizon)),
      evaluations,
      selected,
      validationStart: null,
      reason: `Only ${values.length} complete month(s): too few to validate models, so the mean of the last ${Math.min(12, values.length)} month(s) is used.`,
      fallback: true,
      intermittent,
      residuals: residualsOf('mean'),
    };
  }

  // One-month MAE is the primary metric. For multi-month horizons, when
  // three-month-ahead errors exist for every candidate, both are averaged so
  // a model that only tracks the last month (e.g. repeats a spike) loses.
  const multiStep = horizon > 1 && validated.every((evaluation) => evaluation.validation3);
  const score = (evaluation: ModelEvaluation) =>
    multiStep ? (evaluation.validation!.mae + evaluation.validation3!.mae) / 2 : evaluation.validation!.mae;
  const bestScore = Math.min(...validated.map(score));
  const limit = bestScore * (1 + rules.simplicityTolerance) + 1e-9;
  const selected = validated
    .filter((evaluation) => score(evaluation) <= limit)
    .sort((a, b) => a.complexity - b.complexity || score(a) - score(b) || a.modelId.localeCompare(b.modelId))[0];
  const model = candidates.find((candidate) => candidate.id === selected.modelId)!;
  const fitted = model.fit(values);
  const best = validated.find((evaluation) => score(evaluation) === bestScore)!;
  const metric = multiStep ? 'average of one- and three-month-ahead MAE' : 'one-month-ahead MAE';
  const scope = intermittent ? ' (irregular spending: averages and intermittent models only)' : '';
  const reason =
    (best.modelId === selected.modelId
      ? `Lowest ${metric} among ${validated.length} candidates over ${selected.validation!.count} rolling validation months.`
      : `Within ${Math.round(rules.simplicityTolerance * 100)}% of the best ${metric} (${best.label}) and simpler.`) + scope;

  return {
    model,
    params: { ...fitted.params },
    forecast: clamp(fitted.forecast(horizon)),
    evaluations,
    selected,
    validationStart: firstOrigin,
    reason,
    fallback: false,
    intermittent,
    residuals: residualsOf(selected.modelId),
  };
}
