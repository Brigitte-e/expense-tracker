import { metrics, rollingOrigin, selectModel } from '../backtest/backtest';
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
} from './models';

describe('forecasting models', () => {
  it('naive repeats the last observation', () => {
    expect(naive.fit([1, 2, 3]).forecast(3)).toEqual([3, 3, 3]);
  });

  it('historical mean and moving averages', () => {
    expect(historicalMean.fit([1, 2, 3, 6]).forecast(1)).toEqual([3]);
    expect(movingAverage(3).fit([100, 1, 2, 3]).forecast(2)).toEqual([2, 2]);
    // Weights 1, 2, 3: (1·1 + 2·2 + 3·3) / 6.
    expect(weightedMovingAverage(3).fit([1, 2, 3]).forecast(1)[0]).toBeCloseTo(14 / 6, 12);
  });

  it('exponential smoothing picks alpha from training data and returns a flat forecast', () => {
    const fitted = simpleExponentialSmoothing().fit([10, 10, 10, 20, 20, 20, 20]);
    expect(fitted.params.alpha).toBeGreaterThan(0.5);
    const [first, second] = fitted.forecast(2);
    expect(first).toBe(second);
    // level: 0 → 0.5·10 + 0.5·0 = 5 → 0.5·10 + 0.5·5 = 7.5
    expect(simpleExponentialSmoothing(0.5).fit([0, 10, 10]).forecast(1)[0]).toBe(7.5);
  });

  it('damped Holt follows a trend but flattens it over long horizons', () => {
    const linear = Array.from({ length: 12 }, (_, i) => 100 + 10 * i);
    const fitted = dampedHolt().fit(linear);
    const forecast = fitted.forecast(60);
    expect(forecast[0]).toBeGreaterThan(linear[11]);
    expect(forecast[59] - forecast[58]).toBeLessThan(forecast[1] - forecast[0]);
    const undamped = dampedHolt([1]).fit(linear).forecast(3);
    expect(undamped[0]).toBeCloseTo(220, 0);
  });

  it('seasonal naive repeats last year beyond twelve months', () => {
    const year = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
    expect(seasonalNaive.fit([0, ...year]).forecast(14)).toEqual([...year, 1, 2]);
  });

  it('intermittent models separate frequency from size', () => {
    const values = [0, 0, 300, 0, 0, 0, 300, 0, 0, 0, 0, 300];
    const rate = intermittentRate().fit(values);
    expect(rate.params.probability).toBeCloseTo(0.25, 12);
    expect(rate.params.size).toBe(300);
    expect(rate.forecast(1)[0]).toBeCloseTo(75, 12);
    expect(croston().fit(values).forecast(1)[0]).toBeGreaterThan(0);
    expect(croston().fit([0, 0, 0, 0, 0, 0]).forecast(1)[0]).toBe(0);
  });

  it('(14) is deterministic for identical inputs', () => {
    const values = [5, 9, 3, 12, 8, 7, 11, 6, 10, 9, 13, 4, 8];
    for (const model of [naive, historicalMean, simpleExponentialSmoothing(), dampedHolt(), seasonalNaive, croston()]) {
      expect(model.fit(values).forecast(6)).toEqual(model.fit([...values]).forecast(6));
    }
  });

  it('rejects series that are too short', () => {
    expect(() => seasonalNaive.fit([1, 2, 3])).toThrow(/at least 12/);
  });
});

describe('backtesting and selection', () => {
  it('computes MAE, RMSE, WAPE and bias', () => {
    const result = metrics([
      { origin: 3, horizon: 1, predicted: 110, actual: 100 },
      { origin: 4, horizon: 1, predicted: 70, actual: 100 },
    ]);
    expect(result).toEqual({ count: 2, mae: 20, rmse: Math.sqrt((100 + 900) / 2), wape: 0.2, bias: -10 });
    expect(metrics([{ origin: 1, horizon: 1, predicted: 1, actual: 0 }])?.wape).toBeNull();
  });

  it('(16) never shows a model the value it predicts or anything later', () => {
    const values = [1, 2, 3, 4, 5, 6, 7, 8];
    const seen: number[][] = [];
    const spy: ForecastModel = {
      id: 'spy',
      label: 'spy',
      family: 'BASELINE',
      complexity: 0,
      minObservations: 1,
      fit(training) {
        seen.push([...training]);
        return { params: {}, forecast: (h) => Array.from({ length: h }, () => 0) };
      },
    };
    const points = rollingOrigin(values, spy, { firstOrigin: 3, horizon: 2 });
    points.forEach((point, index) => {
      expect(seen[index]).toEqual(values.slice(0, point.origin));
      expect(seen[index]).not.toContain(point.actual);
      expect(point.actual).toBe(values[point.origin + 1]);
    });
  });

  it('(15) chooses the model with the lowest validation error', () => {
    // Strong annual pattern: same-month-last-year beats averages.
    const year = [100, 400, 100, 400, 100, 400, 900, 900, 100, 400, 100, 400];
    const values = [...year, ...year];
    const selection = selectModel(values, 3, { clampAtZero: true });
    expect(selection.model.id).toBe('seasonal_naive');
    expect(selection.selected.validation!.mae).toBe(0);
    const maes = selection.evaluations.filter((e) => e.validation).map((e) => e.validation!.mae);
    expect(selection.selected.validation!.mae).toBe(Math.min(...maes));
  });

  it('prefers the simplest model when errors are equal', () => {
    const selection = selectModel(Array.from({ length: 10 }, () => 250), 1);
    expect(selection.model.id).toBe('naive');
    expect(selection.forecast).toEqual([250]);
  });

  it('weighs three-month-ahead accuracy for longer horizons, so a one-off spike is not repeated', () => {
    const values = [80, 70, 90, 75, 85, 80, 70, 90, 75, 85, 80, 70, 90, 75, 85, 80, 70, 400];
    const selection = selectModel(values, 12, { clampAtZero: true });
    expect(selection.model.id).not.toBe('naive');
    expect(selection.forecast[0]).toBeLessThan(200);
    expect(selection.reason).toMatch(/three-month/);
  });

  it('does not let a zero-heavy series repeat its last spike', () => {
    const values = [0, 0, 120, 0, 0, 0, 0, 90, 0, 0, 0, 0, 150, 0, 0, 0, 0, 360];
    const selection = selectModel(values, 12, { clampAtZero: true });
    expect(selection.intermittent).toBe(true);
    expect(['AVERAGE', 'INTERMITTENT']).toContain(selection.model.family);
    expect(selection.forecast[0]).toBeLessThan(100);
    // The naive baseline is still evaluated for comparison.
    expect(selection.evaluations.map((e) => e.modelId)).toContain('naive');
  });

  it('only considers seasonal models with two full years of history', () => {
    const ids = (n: number) => selectModel(Array.from({ length: n }, (_, i) => 100 + i), 1).evaluations.map((e) => e.modelId);
    expect(ids(23)).not.toContain('seasonal_naive');
    expect(ids(30)).toContain('seasonal_naive');
  });

  it('falls back to a transparent mean when history is too short to validate', () => {
    const selection = selectModel([100, 120], 2);
    expect(selection.fallback).toBe(true);
    expect(selection.model.id).toBe('mean');
    expect(selection.forecast).toEqual([110, 110]);
  });

  it('drops data-hungry candidates instead of falling back when they leave too few validation months', () => {
    const values = Array.from({ length: 13 }, (_, i) => 100 + (i % 2) * 10);
    const selection = selectModel(values, 1);
    expect(selection.fallback).toBe(false);
    expect(selection.evaluations.map((e) => e.modelId)).not.toContain('seasonal_naive');
  });

  it('clamps negative forecasts for spending', () => {
    const falling = [500, 400, 300, 200, 100, 50, 20, 10, 5, 2, 1, 0];
    const selection = selectModel(falling, 24, { clampAtZero: true });
    expect(Math.min(...selection.forecast)).toBeGreaterThanOrEqual(0);
  });
});
