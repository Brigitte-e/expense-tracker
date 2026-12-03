/**
 * Mapping of the app's expense categories to ECOICOP ver. 2 (COICOP 2018)
 * codes used by Eurostat's `prc_hicp_minr` (dimension `coicop18`).
 */

export const GENERAL_INDEX = 'TOTAL';

/** Top-level divisions, verified against the live dataset (Dec 2026). */
export const COICOP_DIVISIONS: Record<string, string> = {
  CP01: 'Food and non-alcoholic beverages',
  CP02: 'Alcoholic beverages, tobacco and narcotics',
  CP03: 'Clothing and footwear',
  CP04: 'Housing, water, electricity, gas and other fuels',
  CP05: 'Furnishings, household equipment and routine household maintenance',
  CP06: 'Health',
  CP07: 'Transport',
  CP08: 'Information and communication',
  CP09: 'Recreation, sport and culture',
  CP10: 'Education services',
  CP11: 'Restaurants and accommodation services',
  CP12: 'Insurance and financial services',
  CP13: 'Personal care, social protection and miscellaneous goods and services',
};

export interface CategoryMapping {
  category: string;
  /** ECOICOP code, or null for "general index". Ignored when excluded. */
  coicop: string | null;
  /** Non-consumption category: never inflation-adjusted. */
  excluded: boolean;
  source: 'DEFAULT' | 'USER';
}

/**
 * Defaults for the app's built-in categories. Anything not listed uses the
 * general index (`TOTAL`) until the user maps it.
 */
export const DEFAULT_CATEGORY_MAPPINGS: Record<string, { coicop: string | null; excluded: boolean }> = {
  GROCERIES: { coicop: 'CP01', excluded: false },
  RESTAURANTS: { coicop: 'CP11', excluded: false },
  TRANSPORT: { coicop: 'CP07', excluded: false },
  SHOPPING: { coicop: null, excluded: false },
  ENTERTAINMENT: { coicop: 'CP09', excluded: false },
  HEALTH: { coicop: 'CP06', excluded: false },
  BEAUTY: { coicop: 'CP131', excluded: false },
  EDUCATION: { coicop: 'CP10', excluded: false },
  HOUSING: { coicop: 'CP04', excluded: false },
  // Streaming and app subscriptions: recreation and culture services.
  SUBSCRIPTIONS: { coicop: 'CP09', excluded: false },
  UTILITIES: { coicop: 'CP045', excluded: false },
  INSURANCE: { coicop: 'CP121', excluded: false },
  CLOTHING: { coicop: 'CP03', excluded: false },
  TRAVEL: { coicop: 'CP11', excluded: false },
  // Taxes aren't consumer prices, so inflation doesn't apply to them.
  TAXES: { coicop: null, excluded: true },
  SALARY: { coicop: null, excluded: true },
  TRANSFER: { coicop: null, excluded: true },
  OTHER: { coicop: null, excluded: false },
};

/** Codes the sync fetches by default: the general index and all divisions. */
export const DEFAULT_SYNC_CODES = [GENERAL_INDEX, ...Object.keys(COICOP_DIVISIONS)];

const COICOP_CODE = /^CP\d{2,6}$/;

export function isCoicopCode(code: string): boolean {
  return code === GENERAL_INDEX || COICOP_CODE.test(code);
}

/**
 * The fallback chain for a code: the code, its parents, then the general
 * index. 'CP0451' → ['CP0451', 'CP045', 'CP04', 'TOTAL'].
 */
export function fallbackChain(code: string | null): string[] {
  if (!code || code === GENERAL_INDEX) {
    return [GENERAL_INDEX];
  }
  const chain: string[] = [];
  for (let length = code.length; length >= 4; length -= 1) {
    chain.push(code.slice(0, length));
  }
  chain.push(GENERAL_INDEX);
  return chain;
}

/** Applies user rows over the defaults for the given categories. */
export function resolveMappings(
  categories: readonly string[],
  userRows: readonly { categoryName: string; coicop: string | null; excluded: boolean }[],
): CategoryMapping[] {
  const user = new Map(userRows.map((row) => [row.categoryName.toUpperCase(), row]));
  return [...new Set(categories.map((category) => category.toUpperCase()))]
    .sort()
    .map((category) => {
      const row = user.get(category);
      if (row) {
        return { category, coicop: row.coicop, excluded: row.excluded, source: 'USER' };
      }
      const fallback = DEFAULT_CATEGORY_MAPPINGS[category] ?? {
        coicop: null,
        excluded: false,
      };
      return { category, ...fallback, source: 'DEFAULT' };
    });
}
