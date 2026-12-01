import type { CategoryDto, TransactionDto } from '@/lib/api/generated/model';
import { formatEnum } from './format';

const FALLBACK_CATEGORY = 'OTHER';

/**
 * The category the user chose for a transaction. Without one, the rules in the
 * list decide it. The winner is the highest priority, then the longest pattern, then
 * alphabetical order. The API filters and sums by category the same way
 * (findWinningRule in api/src/categories/category-rules.ts); keep the two in
 * step.
 */
export function createCategoryLookup(categories: CategoryDto[]) {
  const rules = categories
    .flatMap(({ name, rules }) =>
      rules.map(({ pattern, priority }) => ({ name, pattern, priority })),
    )
    .sort(
      (a, b) =>
        b.priority - a.priority ||
        b.pattern.length - a.pattern.length ||
        (a.pattern < b.pattern ? -1 : 1),
    );

  const names = new Map(categories.map(({ id, name }) => [id, name]));

  return ({
    description,
    categoryId,
  }: Pick<TransactionDto, 'description' | 'categoryId'>): string => {
    const chosen = categoryId && names.get(categoryId);
    if (chosen) return chosen;

    const text = description.toUpperCase();
    const winner = rules.find(({ pattern }) =>
      text.includes(pattern.toUpperCase()),
    );
    return winner?.name ?? FALLBACK_CATEGORY;
  };
}

export function toCategoryOptions(categories: CategoryDto[]) {
  return categories.map(({ name }) => ({
    value: name,
    label: formatEnum(name),
  }));
}
