import { isMonthKey } from '../../forecasting/core/calendar';
import { parseJsonStat } from '../../forecasting/core/inflation/jsonstat';
import type { PriceObservation } from '../../forecasting/core/inflation/price-series';
import { fetchJsonWithRetry, type FetchFn } from './http';
import type { InflationProvider, ProviderRequest, ProviderResult } from './inflation-provider';

/**
 * Eurostat HICP, ECOICOP ver. 2, monthly (`prc_hicp_minr`).
 *
 * Verified against live metadata (Dec 2026): dimensions
 * freq, unit, coicop18, geo, time; units I25 (index 2025=100), I15,
 * RCH_M and RCH_A (rates in percent), RCH_MV12MAVR. History from 2010-01.
 */
export const EUROSTAT_SOURCE = 'EUROSTAT';
export const EUROSTAT_DATASET = 'prc_hicp_minr';
export const EUROSTAT_INDEX_UNIT = 'I25';
const BASE_URL = 'https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/';

/** Countries with an HICP in the dataset (Eurostat geo codes). */
export const EUROSTAT_COUNTRIES = new Set([
  'AT', 'BE', 'BG', 'CY', 'CZ', 'DE', 'DK', 'EE', 'EL', 'ES', 'FI', 'FR', 'HR',
  'HU', 'IE', 'IT', 'LT', 'LU', 'LV', 'MT', 'NL', 'PL', 'PT', 'RO', 'SE', 'SI',
  'SK', 'IS', 'NO', 'CH', 'TR', 'MK', 'RS', 'ME', 'AL',
]);

export interface EurostatOptions {
  timeoutMs?: number;
  retries?: number;
  baseDelayMs?: number;
  fetchFn?: FetchFn;
  sleep?: (ms: number) => Promise<void>;
}

/** Eurostat spells Greece 'EL'; accept the ISO code too. */
export function toEurostatGeo(country: string): string {
  const upper = country.toUpperCase();
  return upper === 'GR' ? 'EL' : upper;
}

export function buildEurostatUrl(request: ProviderRequest): string {
  const params = new URLSearchParams({ format: 'JSON', lang: 'EN', geo: toEurostatGeo(request.country) });
  for (const unit of [EUROSTAT_INDEX_UNIT, 'RCH_A', 'RCH_M']) params.append('unit', unit);
  for (const code of request.codes) params.append('coicop18', code);
  params.append('sinceTimePeriod', request.since);
  return `${BASE_URL}${EUROSTAT_DATASET}?${params.toString()}`;
}

/** 4.1 (percent) → 0.041, without binary-float noise such as 0.040999…. */
function percentToFraction(value: number | null): number | null {
  return value === null ? null : Number((value / 100).toFixed(12));
}

/** Combines the index and rate cells of each (category, month) into one observation. */
export function toObservations(dataset: unknown): PriceObservation[] {
  const cells = parseJsonStat(dataset);
  const byKey = new Map<string, PriceObservation>();
  for (const cell of cells) {
    const { unit, coicop18: coicop, time: period } = cell.coordinates;
    if (!unit || !coicop || !period || !isMonthKey(period)) continue;
    const key = `${coicop}|${period}`;
    const observation = byKey.get(key) ?? {
      coicop,
      period,
      index: null,
      indexBase: EUROSTAT_INDEX_UNIT,
      annualRate: null,
      monthlyRate: null,
      status: null,
    };
    if (unit === EUROSTAT_INDEX_UNIT) {
      observation.index = cell.value;
      observation.status = cell.status ?? observation.status;
    } else if (unit === 'RCH_A') {
      // Published in percent; stored as a fraction.
      observation.annualRate = percentToFraction(cell.value);
      observation.status ??= cell.status;
    } else if (unit === 'RCH_M') {
      observation.monthlyRate = percentToFraction(cell.value);
      observation.status ??= cell.status;
    } else {
      continue;
    }
    byKey.set(key, observation);
  }
  return [...byKey.values()].sort(
    (a, b) => a.coicop.localeCompare(b.coicop) || a.period.localeCompare(b.period),
  );
}

/** Registered through a factory (see InflationModule), not by Nest's class injection. */
export class EurostatInflationProvider implements InflationProvider {
  readonly source = EUROSTAT_SOURCE;
  readonly dataset = EUROSTAT_DATASET;
  private readonly options: Required<Omit<EurostatOptions, 'fetchFn' | 'sleep'>> & EurostatOptions;

  constructor(options: EurostatOptions = {}) {
    this.options = {
      timeoutMs: options.timeoutMs ?? Number(process.env['INFLATION_HTTP_TIMEOUT_MS'] ?? 20_000),
      retries: options.retries ?? 3,
      baseDelayMs: options.baseDelayMs ?? 1_000,
      fetchFn: options.fetchFn,
      sleep: options.sleep,
    };
  }

  supports(country: string): boolean {
    return EUROSTAT_COUNTRIES.has(toEurostatGeo(country));
  }

  async fetchObservations(request: ProviderRequest): Promise<ProviderResult> {
    if (!this.supports(request.country)) {
      throw new Error(`Eurostat has no HICP for ${request.country}`);
    }
    const body = await fetchJsonWithRetry(buildEurostatUrl(request), this.options);
    const updated =
      typeof body === 'object' && body !== null && typeof (body as { updated?: unknown }).updated === 'string'
        ? (body as { updated: string }).updated
        : null;
    return {
      source: this.source,
      dataset: this.dataset,
      publishedAt: updated,
      observations: toObservations(body),
    };
  }
}
