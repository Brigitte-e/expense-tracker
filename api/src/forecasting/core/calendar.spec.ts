import {
  addMonths,
  clampDay,
  dayKeyInZone,
  daysInMonth,
  monthDiff,
  monthRange,
} from './calendar';

describe('calendar', () => {
  it('buckets instants by the user timezone', () => {
    // 23:30 UTC on Jan 31 is already Feb 1 in Madrid (UTC+1).
    expect(dayKeyInZone('2026-01-31T23:30:00Z', 'Europe/Madrid')).toBe('2026-02-01');
    expect(dayKeyInZone('2026-01-31T23:30:00Z', 'UTC')).toBe('2026-01-31');
  });

  it('does month arithmetic across years', () => {
    expect(addMonths('2025-11', 3)).toBe('2026-02');
    expect(addMonths('2026-01', -1)).toBe('2025-12');
    expect(monthDiff('2025-11', '2026-02')).toBe(3);
    expect(monthRange('2025-12', '2026-02')).toEqual(['2025-12', '2026-01', '2026-02']);
    expect(monthRange('2026-02', '2026-01')).toEqual([]);
  });

  it('uses real month lengths', () => {
    expect(daysInMonth('2024-02')).toBe(29);
    expect(daysInMonth('2026-02')).toBe(28);
    expect(daysInMonth('2026-04')).toBe(30);
    expect(clampDay('2026-02', 31)).toBe('2026-02-28');
  });
});
