import type { Selection } from '../backtest/backtest';
import { reconcileSpending } from './engine';

/** A category model reduced to what reconciliation reads: its validation errors. */
const errors = (values: number[]) =>
  ({ residuals: values.map((error, i) => ({ index: 3 + i, error })) }) as unknown as Selection;

describe('reconcileSpending', () => {
  const steps = [1, 2, 3];
  // A steady total: its model forecast past months without error.
  const total = [400, 400, 400, 400, 400, 400, 400, 400];

  it('scales categories to the total model when it was clearly more accurate', () => {
    // Both categories over-forecast the same months, so their errors add up.
    const selections = new Map([
      ['A', errors([50, 60, 40, 50, 50])],
      ['B', errors([30, 20, 40, 30, 30])],
    ]);
    const variableReal = new Map([
      ['A', [300, 300, 300]],
      ['B', [200, 200, 200]],
    ]);
    const result = reconcileSpending({ total, selections, variableReal, steps, maxStep: 3 });
    expect(result.validationMonths).toBe(5);
    expect(result.bottomUpMae).toBeCloseTo(80, 6);
    expect(result.aggregateMae).toBeCloseTo(0, 6);
    expect(result.method).toBe('TOP_DOWN');
    expect(result.scale).toBeCloseTo(400 / 500, 10);
    // Shares stay, the total follows the total model.
    expect(variableReal.get('A')![0]).toBeCloseTo(240, 6);
    expect(variableReal.get('B')![0]).toBeCloseTo(160, 6);
  });

  it('keeps the category sum when it was as accurate as the total', () => {
    const selections = new Map([
      ['A', errors([0, 0, 0, 0, 0])],
      ['B', errors([0, 0, 0, 0, 0])],
    ]);
    const variableReal = new Map([
      ['A', [300, 300, 300]],
      ['B', [100, 100, 100]],
    ]);
    const result = reconcileSpending({ total, selections, variableReal, steps, maxStep: 3 });
    expect(result.method).toBe('BOTTOM_UP');
    expect(variableReal.get('A')).toEqual([300, 300, 300]);
  });

  it('keeps the category sum with fewer than three shared validation months', () => {
    const selections = new Map([
      ['A', errors([50, 60])],
      ['B', errors([30, 20])],
    ]);
    const variableReal = new Map([
      ['A', [300, 300, 300]],
      ['B', [200, 200, 200]],
    ]);
    expect(reconcileSpending({ total, selections, variableReal, steps, maxStep: 3 }).method).toBe('BOTTOM_UP');
  });
});
