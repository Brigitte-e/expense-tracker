'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const ITEMS = [
  { href: '/dashboard', label: 'Dashboard' },
  { href: '/transactions', label: 'Transactions' },
  { href: '/forecasting', label: 'Forecasting' },
  { href: '/settings', label: 'Settings' },
] as const;

// A sidebar on desktop, a top bar on small screens.
export function SideMenu() {
  const pathname = usePathname();

  return (
    <aside className="sticky top-0 z-10 flex shrink-0 flex-col gap-2 border-b border-zinc-200 bg-background p-3 md:h-dvh md:w-56 md:gap-6 md:overflow-y-auto md:border-r md:border-b-0 md:p-4 dark:border-zinc-800">
      <p className="px-3 font-semibold md:pt-2">Expense Tracker</p>
      <nav aria-label="Main">
        <ul className="flex gap-1 overflow-x-auto md:flex-col">
          {ITEMS.map(({ href, label }) => {
            const isCurrent = pathname === href;
            const isActive = isCurrent || pathname.startsWith(`${href}/`);
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={
                    isCurrent ? 'page' : isActive ? 'true' : undefined
                  }
                  className={`block rounded-md px-3 py-2 text-sm font-medium -outline-offset-2 transition-colors ${
                    isActive
                      ? 'bg-zinc-100 text-foreground dark:bg-zinc-800'
                      : 'text-zinc-600 hover:bg-zinc-50 hover:text-foreground dark:text-zinc-400 dark:hover:bg-zinc-900'
                  }`}
                >
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </aside>
  );
}
