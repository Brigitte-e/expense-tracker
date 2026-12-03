import { Inject, Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { addMonths, dayKeyInZone, monthOfDay, type MonthKey } from '../forecasting/core/calendar';
import { DEFAULT_SYNC_CODES } from '../forecasting/core/inflation/mapping';
import { InflationRepository, type SyncState } from './inflation.repository';
import { INFLATION_PROVIDER, type InflationProvider } from './providers/inflation-provider';

export type SyncOutcome = 'UPDATED' | 'UNCHANGED' | 'FAILED' | 'UNSUPPORTED';

export interface SyncResult {
  country: string;
  outcome: SyncOutcome;
  inserted: number;
  revised: number;
  error: string | null;
  status: InflationStatus;
}

export interface InflationStatus {
  source: string;
  dataset: string;
  country: string;
  supported: boolean;
  lastAttemptAt: string | null;
  lastSuccessAt: string | null;
  lastError: string | null;
  latestPeriod: string | null;
  publishedAt: string | null;
  observationCount: number;
  /** True when the newest stored month is older than publication lag allows. */
  stale: boolean;
}

/** Months the newest observation may lag the current month before it is stale. */
const MAX_LAG_MONTHS = 2;
/** Minimum time between automatic (on-read) refresh attempts. */
const AUTO_RETRY_MS = 12 * 60 * 60 * 1000;
/** Minimum time between manual sync requests per country. */
const MANUAL_COOLDOWN_MS = 10 * 60 * 1000;

export function historyStart(): MonthKey {
  const configured = process.env['INFLATION_HISTORY_START'];
  return configured && /^\d{4}-\d{2}$/.test(configured) ? configured : '2015-01';
}

export function isStale(latestPeriod: string | null, today: Date): boolean {
  if (!latestPeriod) return true;
  const current = monthOfDay(dayKeyInZone(today, 'UTC'));
  return latestPeriod < addMonths(current, -MAX_LAG_MONTHS);
}

/**
 * Keeps local copies of official inflation statistics current. Statistics
 * are published monthly, so the daily job is a cheap "anything new?" check.
 * A failed sync records the error and leaves stored observations untouched.
 */
@Injectable()
export class InflationSyncService {
  private readonly logger = new Logger(InflationSyncService.name);
  private readonly inFlight = new Map<string, Promise<SyncResult>>();

  constructor(
    @Inject(INFLATION_PROVIDER) private readonly provider: InflationProvider,
    private readonly repository: InflationRepository,
  ) {}

  get source(): string {
    return this.provider.source;
  }

  get dataset(): string {
    return this.provider.dataset;
  }

  supports(country: string): boolean {
    return this.provider.supports(country);
  }

  async status(country: string, now = new Date()): Promise<InflationStatus> {
    const upper = country.toUpperCase();
    const state = await this.repository.syncState(this.provider.source, upper);
    return this.toStatus(upper, state, now);
  }

  /** Syncs one country; concurrent calls for the same country share one run. */
  sync(country: string, now = new Date()): Promise<SyncResult> {
    const upper = country.toUpperCase();
    const running = this.inFlight.get(upper);
    if (running) return running;
    const run = this.runSync(upper, now).finally(() => this.inFlight.delete(upper));
    this.inFlight.set(upper, run);
    return run;
  }

  /** A user-requested sync, rate-limited per country. */
  async syncManually(country: string, now = new Date()): Promise<SyncResult> {
    const status = await this.status(country, now);
    if (
      status.lastAttemptAt &&
      now.getTime() - new Date(status.lastAttemptAt).getTime() < MANUAL_COOLDOWN_MS &&
      !status.lastError
    ) {
      return { country: status.country, outcome: 'UNCHANGED', inserted: 0, revised: 0, error: null, status };
    }
    return this.sync(country, now);
  }

  /**
   * Called before inflation data is read. With no local data it waits for a
   * sync (bounded by the provider's timeouts); with stale data it refreshes
   * in the background at most every 12 hours.
   */
  async ensureFresh(country: string, now = new Date()): Promise<InflationStatus> {
    const status = await this.status(country, now);
    if (!status.supported) return status;
    if (status.observationCount === 0) {
      if (!status.lastAttemptAt || now.getTime() - new Date(status.lastAttemptAt).getTime() > MANUAL_COOLDOWN_MS) {
        return (await this.sync(country, now)).status;
      }
      return status;
    }
    const lastAttempt = status.lastAttemptAt ? new Date(status.lastAttemptAt).getTime() : 0;
    if (status.stale && now.getTime() - lastAttempt > AUTO_RETRY_MS) {
      void this.sync(country, now);
    }
    return status;
  }

  @Cron('0 30 6 * * *', { name: 'inflation-sync', timeZone: 'Europe/Madrid' })
  async scheduledSync(): Promise<void> {
    if (process.env['INFLATION_SYNC_ENABLED'] === 'false') return;
    const countries = new Set(['ES', ...(await this.repository.configuredCountries())]);
    for (const country of countries) {
      if (!this.supports(country)) continue;
      const result = await this.sync(country);
      this.logger.log(`Inflation sync ${country}: ${result.outcome} (+${result.inserted}, ~${result.revised})`);
    }
  }

  private async runSync(country: string, now: Date): Promise<SyncResult> {
    const previous = await this.repository.syncState(this.provider.source, country);
    if (!this.provider.supports(country)) {
      return {
        country,
        outcome: 'UNSUPPORTED',
        inserted: 0,
        revised: 0,
        error: null,
        status: this.toStatus(country, previous, now),
      };
    }

    const attemptAt = now.toISOString();
    try {
      const codes = [...new Set([...DEFAULT_SYNC_CODES, ...(await this.repository.mappedCodes())])].sort();
      const result = await this.provider.fetchObservations({ country, codes, since: historyStart() });
      const summary = await this.repository.upsertObservations({
        source: result.source,
        dataset: result.dataset,
        country,
        observations: result.observations,
        retrievedAt: attemptAt,
        publishedAt: result.publishedAt,
      });
      const stored = await this.repository.observations(result.dataset, country);
      const latestPeriod = stored.reduce<string | null>(
        (latest, row) => (row.index !== null && (!latest || row.period > latest) ? row.period : latest),
        null,
      );
      const state: SyncState = {
        source: this.provider.source,
        country,
        lastAttemptAt: attemptAt,
        lastSuccessAt: attemptAt,
        lastError: null,
        latestPeriod,
        publishedAt: result.publishedAt,
        observationCount: stored.length,
      };
      await this.repository.saveSyncState(state);
      return {
        country,
        outcome: summary.inserted + summary.revised > 0 ? 'UPDATED' : 'UNCHANGED',
        inserted: summary.inserted,
        revised: summary.revised,
        error: null,
        status: this.toStatus(country, state, now),
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      this.logger.warn(`Inflation sync ${country} failed: ${message}`);
      const state: SyncState = {
        source: this.provider.source,
        country,
        lastAttemptAt: attemptAt,
        lastSuccessAt: previous?.lastSuccessAt ?? null,
        lastError: message.slice(0, 500),
        latestPeriod: previous?.latestPeriod ?? null,
        publishedAt: previous?.publishedAt ?? null,
        observationCount: previous?.observationCount ?? 0,
      };
      await this.repository.saveSyncState(state).catch(() => undefined);
      return {
        country,
        outcome: 'FAILED',
        inserted: 0,
        revised: 0,
        error: state.lastError,
        status: this.toStatus(country, state, now),
      };
    }
  }

  private toStatus(country: string, state: SyncState | null, now: Date): InflationStatus {
    return {
      source: this.provider.source,
      dataset: this.provider.dataset,
      country,
      supported: this.provider.supports(country),
      lastAttemptAt: state?.lastAttemptAt ?? null,
      lastSuccessAt: state?.lastSuccessAt ?? null,
      lastError: state?.lastError ?? null,
      latestPeriod: state?.latestPeriod ?? null,
      publishedAt: state?.publishedAt ?? null,
      observationCount: state?.observationCount ?? 0,
      stale: isStale(state?.latestPeriod ?? null, now),
    };
  }
}
