import * as z from 'zod';
import type { TransactionsControllerFindAllParams } from '@/lib/api/generated/model';
import {
  TransactionsControllerFindAllQueryParams,
  transactionsControllerFindAllQueryPageSizeDefault as DEFAULT_PAGE_SIZE,
} from '@/lib/api/generated/zod/transactions/transactions.zod';

// The list's state (filters and page) lives in the URL, using the same
// parameter names as the API.

export const PAGE_SIZES = [10, 20, 50, 100] as const;

const FILTER_NAMES = [
  'search',
  'category',
  'type',
  'accountId',
  'from',
  'to',
  'minAmount',
  'maxAmount',
] as const;

/** The filter form holds every value as a string, '' meaning "any". */
export type FilterValues = Record<(typeof FILTER_NAMES)[number], string>;

export type ListParams = {
  filters: FilterValues;
  page: number;
  pageSize: number;
};

const query = TransactionsControllerFindAllQueryParams.shape;
// Plain decimals only: Number() would also accept '', '0x10' and '1e3'.
const decimal = z.string().regex(/^\d+(\.\d+)?$/);

const FILTER_SCHEMAS: Record<keyof FilterValues, z.ZodType> = {
  search: query.search,
  category: query.category,
  type: query.type,
  accountId: query.accountId,
  from: query.from,
  to: query.to,
  minAmount: decimal,
  maxAmount: decimal,
};

/** Reads the URL, ignoring anything that isn't a valid value. */
export function parseListParams(params: URLSearchParams): ListParams {
  const filters = Object.fromEntries(
    FILTER_NAMES.map((name) => {
      const value = params.get(name)?.trim() ?? '';
      const valid = FILTER_SCHEMAS[name].safeParse(value).success;
      return [name, valid ? value : ''];
    }),
  ) as FilterValues;

  const page = query.page.safeParse(Number(params.get('page') ?? 1));
  const pageSize = Number(params.get('pageSize'));

  return {
    filters,
    page: page.success ? page.data : 1,
    pageSize: PAGE_SIZES.some((size) => size === pageSize)
      ? pageSize
      : DEFAULT_PAGE_SIZE,
  };
}

export function toApiParams({
  filters,
  page,
  pageSize,
}: ListParams): TransactionsControllerFindAllParams {
  const { minAmount, maxAmount, ...rest } = filters;
  const set = Object.fromEntries(
    Object.entries(rest).filter(([, value]) => value !== ''),
  );
  return {
    ...set,
    ...(minAmount !== '' && { minAmount: Number(minAmount) }),
    ...(maxAmount !== '' && { maxAmount: Number(maxAmount) }),
    page,
    pageSize,
  };
}

/** The list's URL, leaving out defaults. */
export function listHref({ filters, page, pageSize }: ListParams): string {
  const params = new URLSearchParams();
  for (const name of FILTER_NAMES) {
    if (filters[name]) params.set(name, filters[name]);
  }
  if (page !== 1) params.set('page', String(page));
  if (pageSize !== DEFAULT_PAGE_SIZE) params.set('pageSize', String(pageSize));
  const search = params.toString();
  return search ? `/transactions?${search}` : '/transactions';
}

export const NO_FILTERS = Object.fromEntries(
  FILTER_NAMES.map((name) => [name, '']),
) as FilterValues;

export function hasFilters(filters: FilterValues): boolean {
  return FILTER_NAMES.some((name) => filters[name] !== '');
}

const amountField = z
  .string()
  .trim()
  .refine(
    (value) => value === '' || decimal.safeParse(value).success,
    'Enter a number such as 12.50',
  );

export const filterFormSchema = z
  .object({
    search: z.string().trim(),
    category: z.string(),
    type: z.string(),
    accountId: z.string(),
    from: z.string(),
    to: z.string(),
    minAmount: amountField,
    maxAmount: amountField,
  })
  .superRefine(({ from, to, minAmount, maxAmount }, context) => {
    if (from && to && from > to) {
      context.addIssue({
        code: 'custom',
        path: ['to'],
        message: 'Must be on or after the start date',
      });
    }
    if (minAmount && maxAmount && Number(minAmount) > Number(maxAmount)) {
      context.addIssue({
        code: 'custom',
        path: ['maxAmount'],
        message: 'Must be at least the minimum',
      });
    }
  });
