import { isValidTimeZone } from './core/calendar';

// A type alias (not an interface) so it is assignable to a JSON column.
export type StartingBalance = {
  /** Decimal string in the currency. */
  amount: string;
  /** 'YYYY-MM-DD': the day the balance was read. */
  asOf: string;
  /** Minimum liquid balance to keep (decimal string); simulations report the risk of going below it. */
  minimum?: string;
};

export interface ResolvedForecastSettings {
  timezone: string;
  inflationCountry: string;
  defaultHorizon: number;
  /** Annual inflation assumptions (fractions) by currency. */
  manualInflation: Record<string, number>;
  startingBalances: Record<string, StartingBalance>;
  simulations: number;
  /** True when the user has not saved any settings yet. */
  isDefault: boolean;
}

export const DEFAULT_FORECAST_SETTINGS: ResolvedForecastSettings = {
  timezone: 'Europe/Madrid',
  inflationCountry: 'ES',
  defaultHorizon: 12,
  manualInflation: {},
  startingBalances: {},
  simulations: 10_000,
  isDefault: true,
};

export interface StoredForecastSettings {
  timezone: string;
  inflationCountry: string;
  defaultHorizon: number;
  manualInflation: unknown;
  startingBalances: unknown;
  simulations: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Validates stored JSON defensively: bad entries are dropped, not trusted. */
export function resolveForecastSettings(
  stored: StoredForecastSettings | null | undefined,
): ResolvedForecastSettings {
  if (!stored) {
    return { ...DEFAULT_FORECAST_SETTINGS };
  }

  const manualInflation: Record<string, number> = {};
  if (isRecord(stored.manualInflation)) {
    for (const [currency, rate] of Object.entries(stored.manualInflation)) {
      if (typeof rate === 'number' && Number.isFinite(rate) && rate > -1) {
        manualInflation[currency.toUpperCase()] = rate;
      }
    }
  }

  const startingBalances: Record<string, StartingBalance> = {};
  if (isRecord(stored.startingBalances)) {
    for (const [currency, entry] of Object.entries(stored.startingBalances)) {
      if (
        isRecord(entry) &&
        typeof entry.amount === 'string' &&
        /^-?\d+(\.\d{1,4})?$/.test(entry.amount) &&
        typeof entry.asOf === 'string' &&
        /^\d{4}-\d{2}-\d{2}$/.test(entry.asOf)
      ) {
        startingBalances[currency.toUpperCase()] = {
          amount: entry.amount,
          asOf: entry.asOf,
          ...(typeof entry.minimum === 'string' && /^-?\d+(\.\d{1,4})?$/.test(entry.minimum)
            ? { minimum: entry.minimum }
            : {}),
        };
      }
    }
  }

  return {
    timezone: isValidTimeZone(stored.timezone)
      ? stored.timezone
      : DEFAULT_FORECAST_SETTINGS.timezone,
    inflationCountry: stored.inflationCountry.toUpperCase(),
    defaultHorizon: stored.defaultHorizon,
    manualInflation,
    startingBalances,
    simulations: stored.simulations,
    isDefault: false,
  };
}
