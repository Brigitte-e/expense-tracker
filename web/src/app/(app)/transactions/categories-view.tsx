'use client';

import { useRef, useState } from 'react';
import { useCategoriesControllerFindAll } from '@/lib/api/generated/endpoints/categories/categories';
import type { CategoryPatternDto } from '@/lib/api/generated/model';
import { formatEnum } from '@/lib/transactions/format';
import { RemoveRuleDialog } from './remove-rule-dialog';
import { RuleForm } from './rule-form';

/** The categories, and the rules that put transactions in them. */
export function CategoriesView() {
  const { data, error, refetch, isFetching } = useCategoriesControllerFindAll();
  const [removing, setRemoving] = useState<{
    rule: CategoryPatternDto;
    category: string;
  }>();
  const [status, setStatus] = useState('');
  const regionRef = useRef<HTMLElement>(null);

  function renderResults() {
    // A 401 is redirecting to sign-in (see providers.tsx).
    if (error && error.status !== 401 && !data) {
      return (
        <div role="alert" className="flex flex-wrap items-center gap-3">
          <p>Could not load your categories. {error.message}</p>
          <button
            type="button"
            disabled={isFetching}
            onClick={() => void refetch()}
            className="underline disabled:opacity-60"
          >
            Try again
          </button>
        </div>
      );
    }

    if (!data) return <p className="text-zinc-500">Loading categories…</p>;

    const groups = data.map(({ id, name, rules }) => ({
      id,
      name,
      label: formatEnum(name),
      rules: rules.toSorted(
        (a, b) => b.priority - a.priority || a.pattern.localeCompare(b.pattern),
      ),
    }));

    return (
      <ul className="divide-y divide-zinc-200 text-sm dark:divide-zinc-800">
        {groups.map(({ id, name, label, rules }) => (
          <li key={id} className="grid gap-2 py-4 sm:grid-cols-[10rem_1fr]">
            <h2 className="py-1 font-medium">{label}</h2>
            {rules.length === 0 ? (
              <p className="py-1 text-zinc-500">No rules</p>
            ) : (
              <ul
                aria-label={`${label} rules`}
                className="flex min-w-0 flex-col"
              >
                {rules.map((rule) => (
                  <li
                    key={rule.id}
                    className="flex items-center justify-between gap-4"
                  >
                    <p className="min-w-0 wrap-break-word">
                      {rule.pattern}
                      {rule.priority !== 0 && (
                        <span className="text-zinc-500">
                          {' '}
                          · priority {rule.priority}
                        </span>
                      )}
                    </p>
                    <button
                      type="button"
                      aria-haspopup="dialog"
                      aria-label={`Remove rule ${rule.pattern}`}
                      onClick={() => {
                        setStatus('');
                        setRemoving({ rule, category: name });
                      }}
                      className="shrink-0 rounded-md px-3 py-1 font-medium text-red-600 hover:bg-zinc-100 dark:text-red-400 dark:hover:bg-zinc-900"
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
    );
  }

  return (
    <section
      ref={regionRef}
      tabIndex={-1}
      aria-label="Categories"
      className="flex flex-col gap-6 outline-none"
    >
      <p className="text-sm text-zinc-500">
        Rules decide which category a transaction is shown under, so adding or
        removing one applies to all your transactions right away. If several
        match, the highest priority wins, then the longest text. Transactions
        matching no rule are shown under Other. Uploading a document adds the
        categories you don’t have yet.
      </p>
      <RuleForm
        categories={data ?? []}
        onSubmitted={() => setStatus('')}
        onCreated={({ pattern, category }) =>
          setStatus(`${pattern} added to ${formatEnum(category)}.`)
        }
      />
      <p role="status" className="text-sm empty:hidden">
        {status}
      </p>
      {renderResults()}
      {removing && (
        <RemoveRuleDialog
          key={removing.rule.id}
          {...removing}
          onClose={() => setRemoving(undefined)}
          onRemoved={() => {
            setStatus(`Rule ${removing.rule.pattern} removed`);
            setRemoving(undefined);
            // The button that opened the dialog is going away.
            regionRef.current?.focus();
          }}
        />
      )}
    </section>
  );
}
