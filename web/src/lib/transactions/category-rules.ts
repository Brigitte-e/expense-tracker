import * as z from 'zod';
import {
  CategoryRuleDtoCategory as Category,
  type CategoryRuleDto,
} from '@/lib/api/generated/model';
import { formatEnum } from './format';

export const CATEGORY_OPTIONS = Object.values(Category).map((value) => ({
  value,
  label: formatEnum(value),
}));

// The column is a 32-bit integer; the API only checks that it's an integer.
const MAX_PRIORITY = 2 ** 31 - 1;

/** The rule form holds every value as a string. */
export const ruleFormSchema = z.object({
  pattern: z.string().trim().min(1, 'Enter the text to look for'),
  category: z.string().min(1, 'Choose a category'),
  priority: z
    .string()
    .trim()
    .regex(/^-?\d+$/, 'Enter a whole number')
    .refine(
      (value) => Math.abs(Number(value)) <= MAX_PRIORITY,
      'This number is too large',
    ),
});

/** Every category with its rules, including categories that have none. */
export function groupByCategory(rules: CategoryRuleDto[]) {
  return CATEGORY_OPTIONS.map(({ value, label }) => ({
    category: value,
    label,
    rules: rules
      .filter(({ category }) => category === value)
      .sort(
        (a, b) => b.priority - a.priority || a.pattern.localeCompare(b.pattern),
      ),
  }));
}
