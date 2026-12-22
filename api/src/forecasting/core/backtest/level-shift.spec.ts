import { detectLevelShift } from './level-shift';

describe('detectLevelShift', () => {
  it('finds a clear rise in spending and where it started', () => {
    const values = [1000, 1100, 950, 1050, 2000, 2100, 1950, 2050, 2000, 1980];
    const shift = detectLevelShift(values)!;
    expect(shift.index).toBe(4);
    expect(shift.meanAfter).toBeCloseTo(2013.33, 1);
    expect(shift.relativeChange).toBeGreaterThan(0.8);
  });

  it('ignores noise around a stable level', () => {
    expect(detectLevelShift([2000, 2300, 1800, 2100, 1900, 2250, 2050, 1850, 2200, 2000])).toBeNull();
  });

  it('keeps at least six months after the shift', () => {
    expect(detectLevelShift([1000, 1000, 1000, 1000, 1000, 1000, 3000, 3000, 3000])).toBeNull();
    expect(detectLevelShift([1000, 1000, 1000, 3000, 3000, 3000, 3000, 3000, 3000])?.index).toBe(3);
  });

  it('ignores small relative changes even when very regular', () => {
    expect(detectLevelShift([1000, 1000, 1000, 1050, 1050, 1050, 1050, 1050, 1050])).toBeNull();
  });
});
