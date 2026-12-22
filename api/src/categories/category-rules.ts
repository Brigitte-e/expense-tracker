import { ApiProperty } from '@nestjs/swagger';

/** Every user starts with these; imports add the others their files use. */
export const DEFAULT_CATEGORIES = [
  'GROCERIES',
  'RESTAURANTS',
  'TRANSPORT',
  'SHOPPING',
  'ENTERTAINMENT',
  'HEALTH',
  'BEAUTY',
  'EDUCATION',
  'HOUSING',
  'SUBSCRIPTIONS',
  'TAXES',
  'SALARY',
  'TRANSFER',
  'OTHER',
] as const;

/** Where a transaction goes when no rule matches it. */
export const FALLBACK_CATEGORY = 'OTHER';

/** Below the default 0, so the user's own rules win over imported ones. */
export const IMPORTED_RULE_PRIORITY = -1;

export interface CategoryRuleMatch {
  pattern: string;
  category: string;
  priority: number;
}

export const SEED_CATEGORY_RULES: CategoryRuleMatch[] = [
  { pattern: 'LIDL', category: 'GROCERIES', priority: 0 },
  { pattern: 'MERCADONA', category: 'GROCERIES', priority: 0 },
  { pattern: 'CARREFOUR', category: 'GROCERIES', priority: 0 },
  { pattern: 'MCDONALDS', category: 'RESTAURANTS', priority: 0 },
  { pattern: 'BURGER KING', category: 'RESTAURANTS', priority: 0 },
  { pattern: 'KFC', category: 'RESTAURANTS', priority: 0 },
  { pattern: 'AMAZON', category: 'SHOPPING', priority: 0 },
  { pattern: 'ZARA', category: 'SHOPPING', priority: 0 },
  { pattern: 'H&M', category: 'SHOPPING', priority: 0 },
  { pattern: 'UBER', category: 'TRANSPORT', priority: 0 },
  { pattern: 'CABIFY', category: 'TRANSPORT', priority: 0 },
  { pattern: 'METRO', category: 'TRANSPORT', priority: 0 },
  { pattern: 'SALARY', category: 'SALARY', priority: 0 },
  // Spain's tax agency, as it appears on bank statements.
  { pattern: 'AGENCIA TRIBUTARIA', category: 'TAXES', priority: 0 },
  { pattern: 'AEAT', category: 'TAXES', priority: 0 },
  { pattern: 'NETFLIX', category: 'SUBSCRIPTIONS', priority: 0 },
  { pattern: 'SEPHORA', category: 'BEAUTY', priority: 0 },
  { pattern: 'DRUNI', category: 'BEAUTY', priority: 0 },
];

export interface CreateCategoryRuleDto {
  pattern: string;
  categoryId: string;
  priority: number;
}

export class CreateCategoryRuleBody implements CreateCategoryRuleDto {
  @ApiProperty({ type: String, example: 'NETFLIX' })
  pattern: string;

  @ApiProperty({ type: String, example: 'SUBSCRIPTIONS' })
  categoryId: string;

  @ApiProperty({ type: Number, example: 0, default: 0, required: false })
  priority: number;
}

export interface CategoryRuleResponse {
  id: string;
  pattern: string;
  categoryId: string;
  category: string;
  priority: number;
}

export interface CategoryResponse {
  id: string;
  name: string;
  rules: { id: string; pattern: string; priority: number }[];
}

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
  return UUID.test(value);
}

/** Category names are stored trimmed and in upper case. */
export function normalizeCategory(name: string): string {
  return name.trim().toUpperCase();
}

export function matchesPattern(description: string, pattern: string): boolean {
  return description.toUpperCase().includes(pattern.toUpperCase());
}

/**
 * The rule that decides a description's category: the highest priority, then
 * the longest pattern, then alphabetical order. The web app picks rules the
 * same way (web/src/lib/transactions/categories.ts); keep the two in step.
 */
export function findWinningRule<Rule extends CategoryRuleMatch>(
  description: string,
  rules: readonly Rule[],
): Rule | undefined {
  return rules
    .filter(({ pattern }) => matchesPattern(description, pattern))
    .sort(
      (left, right) =>
        right.priority - left.priority ||
        right.pattern.length - left.pattern.length ||
        (left.pattern < right.pattern ? -1 : 1),
    )[0];
}

export function matchCategory(
  description: string,
  rules: readonly CategoryRuleMatch[],
): string {
  return findWinningRule(description, rules)?.category ?? FALLBACK_CATEGORY;
}
