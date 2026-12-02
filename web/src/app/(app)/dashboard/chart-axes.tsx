import { formatShortMonth, formatTick } from '@/lib/statistics/format';

// Axis pieces the month-by-month charts share. Both lay months out as equal
// columns, with a 3rem gutter on the left for the y-axis labels.

/** The most x-axis labels shown before they're thinned out. */
const MAX_LABELS = 12;

/** Gridlines with their y-axis labels, inside a `relative pl-12` plot. */
export function Gridlines({ ticks }: { ticks: number[] }) {
  const max = ticks[ticks.length - 1];

  return ticks.map((tick) => (
    <div
      key={tick}
      aria-hidden
      className="absolute right-0 left-12 border-t border-zinc-200 dark:border-zinc-800"
      style={{ bottom: `${(tick / max) * 100}%` }}
    >
      <span className="absolute -left-12 w-10 -translate-y-1/2 text-right text-xs text-zinc-500 tabular-nums">
        {formatTick(tick, max)}
      </span>
    </div>
  ));
}

/** Month labels under the plot, thinned out on long ranges. */
export function MonthAxis({ months }: { months: string[] }) {
  // Label every nth month, always including the latest.
  const labelStep = Math.ceil(months.length / MAX_LABELS);
  const labelled = (index: number) =>
    (months.length - 1 - index) % labelStep === 0;
  const firstLabelled = months.findIndex((_, index) => labelled(index));

  return (
    <div aria-hidden className="flex pl-12 text-xs text-zinc-500">
      {months.map((month, index) => (
        <span key={month} className="flex-1 text-center whitespace-nowrap">
          {labelled(index) && (
            <>
              {formatShortMonth(month)}
              {(index === firstLabelled ||
                month.slice(0, 4) !==
                  months[index - labelStep]?.slice(0, 4)) && (
                <span className="hidden sm:inline"> {month.slice(0, 4)}</span>
              )}
            </>
          )}
        </span>
      ))}
    </div>
  );
}

export const TOOLTIP_ALIGN = {
  left: 'left-0',
  center: 'left-1/2 -translate-x-1/2',
  right: 'right-0',
} as const;

/** Keeps a column's tooltip inside the plot near either edge. */
export function tooltipAlign(
  index: number,
  count: number,
): keyof typeof TOOLTIP_ALIGN {
  if (index < count / 3) return 'left';
  if (index >= (count * 2) / 3) return 'right';
  return 'center';
}
