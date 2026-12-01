'use client';

import { useRef, useState } from 'react';
import { useCategoryRulesControllerFindAll } from '@/lib/api/generated/endpoints/category-rules/category-rules';
import type { CategoryRuleDto } from '@/lib/api/generated/model';
import { groupByCategory } from '@/lib/transactions/category-rules';
import { formatEnum } from '@/lib/transactions/format';
import { RemoveRuleDialog } from './remove-rule-dialog';
import { RuleForm } from './rule-form';

/** The categories, and the rules that assign them to imported transactions. */
export function CategoriesView() {
  const { data, error, refetch, isFetching } =
    useCategoryRulesControllerFindAll();
  const [removing, setRemoving] = useState<CategoryRuleDto>();
  const [status, setStatus] = useState('');
  const regionRef = useRef<HTMLElement>(null);

  function renderResults() {
    // A 401 is redirecting to sign-in (see providers.tsx).
    if (error && error.status !== 401 && !data) {
      return (
        <div role="alert" className="flex flex-wrap items-center gap-3">
          <p>Could not load your category rules. {error.message}</p>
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

    if (!data) return <p className="text-zinc-500">Loading category rules…</p>;

    return (
      <ul className="divide-y divide-zinc-200 text-sm dark:divide-zinc-800">
        {groupByCategory(data).map(({ category, label, rules }) => (
          <li
            key={category}
            className="grid gap-2 py-4 sm:grid-cols-[10rem_1fr]"
          >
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
                        setRemoving(rule);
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
        Rules choose a category for transactions when you upload a document.
        Transactions you already have don’t change, and those matching no rule
        go to Other.
      </p>
      <RuleForm
        onSubmitted={() => setStatus('')}
        onCreated={({ pattern, category }) =>
          setStatus(`${pattern} added to ${formatEnum(category)}`)
        }
      />
      <p role="status" className="sr-only">
        {status}
      </p>
      {renderResults()}
      {removing && (
        <RemoveRuleDialog
          key={removing.id}
          rule={removing}
          onClose={() => setRemoving(undefined)}
          onRemoved={() => {
            setStatus(`Rule ${removing.pattern} removed`);
            setRemoving(undefined);
            // The button that opened the dialog is going away.
            regionRef.current?.focus();
          }}
        />
      )}
    </section>
  );
}
