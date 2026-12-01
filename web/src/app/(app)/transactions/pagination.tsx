import Link from 'next/link';
import { useId } from 'react';
import { PAGE_SIZES } from '@/lib/transactions/filters';

type PaginationProps = {
  total: number;
  page: number;
  pageSize: number;
  hrefFor: (page: number) => string;
  onPageSizeChange: (pageSize: number) => void;
};

const ITEM =
  'flex h-9 min-w-9 items-center justify-center rounded-md px-2 text-sm';
const LINK = `${ITEM} hover:bg-zinc-100 dark:hover:bg-zinc-900`;

export function Pagination({
  total,
  page,
  pageSize,
  hrefFor,
  onPageSizeChange,
}: PaginationProps) {
  const pageSizeId = useId();
  const lastPage = Math.max(1, Math.ceil(total / pageSize));
  const first = (page - 1) * pageSize + 1;
  const last = Math.min(page * pageSize, total);

  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div className="flex flex-wrap items-center gap-4 text-sm text-zinc-600 dark:text-zinc-400">
        <p>
          {first}–{last} of {total}
        </p>
        <div className="flex items-center gap-2">
          <label htmlFor={pageSizeId}>Per page</label>
          <select
            id={pageSizeId}
            value={pageSize}
            onChange={(event) => onPageSizeChange(Number(event.target.value))}
            className="rounded-md border border-zinc-300 bg-background px-2 py-1 dark:border-zinc-700"
          >
            {PAGE_SIZES.map((size) => (
              <option key={size}>{size}</option>
            ))}
          </select>
        </div>
      </div>

      {lastPage > 1 && (
        <nav aria-label="Pagination">
          <ul className="flex flex-wrap items-center gap-1">
            <li>
              <StepLink
                label="Previous"
                href={page > 1 ? hrefFor(page - 1) : undefined}
              />
            </li>
            {visiblePages(page, lastPage).map((item, index) => (
              <li key={item ?? `gap-${index}`}>
                {item === null ? (
                  <span aria-hidden className={ITEM}>
                    …
                  </span>
                ) : (
                  <Link
                    href={hrefFor(item)}
                    aria-label={`Page ${item}`}
                    aria-current={item === page ? 'page' : undefined}
                    className={
                      item === page
                        ? `${ITEM} bg-foreground text-background`
                        : LINK
                    }
                  >
                    {item}
                  </Link>
                )}
              </li>
            ))}
            <li>
              <StepLink
                label="Next"
                href={page < lastPage ? hrefFor(page + 1) : undefined}
              />
            </li>
          </ul>
        </nav>
      )}
    </div>
  );
}

function StepLink({ label, href }: { label: string; href?: string }) {
  return href ? (
    <Link href={href} className={LINK}>
      {label}
    </Link>
  ) : (
    <span aria-disabled className={`${ITEM} opacity-40`}>
      {label}
    </span>
  );
}

/** First, last, and the current page's neighbours; null marks a gap. */
function visiblePages(page: number, lastPage: number): (number | null)[] {
  const pages = [1, page - 1, page, page + 1, lastPage].filter(
    (item, index, all) =>
      item >= 1 && item <= lastPage && all.indexOf(item) === index,
  );
  pages.sort((a, b) => a - b);

  return pages.flatMap((item, index) => {
    const gap = index > 0 ? item - pages[index - 1] : 1;
    if (gap === 1) return [item];
    // A gap of one page: show that page instead of an ellipsis.
    return gap === 2 ? [item - 1, item] : [null, item];
  });
}
