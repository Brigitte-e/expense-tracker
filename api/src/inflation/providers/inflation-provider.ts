import type { MonthKey } from '../../forecasting/core/calendar';
import type { PriceObservation } from '../../forecasting/core/inflation/price-series';

export interface ProviderRequest {
  /** ISO 3166 alpha-2 country, provider spelling (e.g. 'ES', 'EL'). */
  country: string;
  /** ECOICOP codes to fetch, e.g. ['TOTAL', 'CP01']. */
  codes: readonly string[];
  /** First month to fetch. */
  since: MonthKey;
}

export interface ProviderResult {
  source: string;
  dataset: string;
  /** When the provider last updated the dataset, if it says. */
  publishedAt: string | null;
  observations: PriceObservation[];
}

/**
 * A source of official consumer price statistics. Implementations receive
 * only public parameters (country, codes, period) and must never be given
 * user or transaction data.
 */
export interface InflationProvider {
  readonly source: string;
  readonly dataset: string;
  supports(country: string): boolean;
  fetchObservations(request: ProviderRequest): Promise<ProviderResult>;
}

export const INFLATION_PROVIDER = Symbol('INFLATION_PROVIDER');
