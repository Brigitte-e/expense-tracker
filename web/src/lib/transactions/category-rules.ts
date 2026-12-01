import * as z from 'zod';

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
