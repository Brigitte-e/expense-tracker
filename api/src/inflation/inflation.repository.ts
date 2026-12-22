import { Injectable } from '@nestjs/common';
import type { PriceObservation } from '../forecasting/core/inflation/price-series';
import { PrismaService } from '../prisma/prisma.service';

export interface UpsertSummary {
  inserted: number;
  revised: number;
  unchanged: number;
}

export interface SyncState {
  source: string;
  country: string;
  lastAttemptAt: string;
  lastSuccessAt: string | null;
  lastError: string | null;
  latestPeriod: string | null;
  publishedAt: string | null;
  observationCount: number;
}

const INSERT_CHUNK = 500;

export interface StoredObservation {
  id: string;
  coicop: string;
  period: string;
  indexValue: number | null;
  indexBase: string;
  annualRate: number | null;
  monthlyRate: number | null;
  status: string | null;
  revision: number;
}

export interface UpsertPlan {
  inserts: PriceObservation[];
  revisions: { id: string; revision: number; observation: PriceObservation }[];
  unchanged: number;
}

function observationFields(observation: PriceObservation) {
  return {
    indexValue: observation.index,
    indexBase: observation.indexBase,
    annualRate: observation.annualRate,
    monthlyRate: observation.monthlyRate,
    status: observation.status,
  };
}

/**
 * Decides what an upsert must write: new (category, month) pairs are
 * inserted, changed values become a new revision, identical ones are left
 * alone. Stored rows missing from the input are never deleted.
 */
export function planObservationUpsert(
  existing: readonly StoredObservation[],
  incoming: readonly PriceObservation[],
): UpsertPlan {
  const byKey = new Map(existing.map((row) => [`${row.coicop}|${row.period}`, row]));
  const plan: UpsertPlan = { inserts: [], revisions: [], unchanged: 0 };
  for (const observation of incoming) {
    const current = byKey.get(`${observation.coicop}|${observation.period}`);
    if (!current) {
      plan.inserts.push(observation);
      continue;
    }
    const changed =
      !sameNumber(current.indexValue, observation.index) ||
      !sameNumber(current.annualRate, observation.annualRate) ||
      !sameNumber(current.monthlyRate, observation.monthlyRate) ||
      current.indexBase !== observation.indexBase ||
      (current.status ?? null) !== (observation.status ?? null);
    if (changed) {
      plan.revisions.push({ id: current.id, revision: current.revision + 1, observation });
    } else {
      plan.unchanged += 1;
    }
  }
  return plan;
}

function sameNumber(a: number | null, b: number | null): boolean {
  return a === b || (a !== null && b !== null && Math.abs(a - b) < 1e-12);
}

/** Stores public price statistics. No user data lives in these tables. */
@Injectable()
export class InflationRepository {
  /** Observations per dataset and country, with the sync version they were read at. */
  private readonly cache = new Map<string, { version: string; rows: Promise<PriceObservation[]> }>();

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Observations for one dataset and country, read once per sync version.
   * `version` must change whenever stored observations change (the sync
   * state's last success and count), so other instances' syncs invalidate it.
   */
  async cachedObservations(dataset: string, country: string, version: string): Promise<PriceObservation[]> {
    const key = `${dataset}|${country}`;
    const cached = this.cache.get(key);
    if (cached?.version === version) return cached.rows;
    const rows = this.observations(dataset, country);
    this.cache.set(key, { version, rows });
    rows.catch(() => {
      if (this.cache.get(key)?.rows === rows) this.cache.delete(key);
    });
    return rows;
  }

  async observations(dataset: string, country: string): Promise<PriceObservation[]> {
    const rows = await this.prisma.client.orm.public.InflationObservation.where({ dataset, country })
      .select('coicop', 'period', 'indexValue', 'indexBase', 'annualRate', 'monthlyRate', 'status', 'revision')
      .all();
    return rows
      .map((row) => ({
        coicop: row.coicop,
        period: row.period,
        index: row.indexValue,
        indexBase: row.indexBase,
        annualRate: row.annualRate,
        monthlyRate: row.monthlyRate,
        status: row.status,
        revision: row.revision,
      }))
      .sort((a, b) => a.coicop.localeCompare(b.coicop) || a.period.localeCompare(b.period));
  }

  /**
   * Inserts new observations and revises changed ones, in one transaction.
   * Identical data writes nothing, so repeated syncs are idempotent. Rows are
   * never deleted: a provider dropping a period leaves the stored value.
   */
  async upsertObservations(input: {
    source: string;
    dataset: string;
    country: string;
    observations: readonly PriceObservation[];
    retrievedAt: string;
    publishedAt: string | null;
  }): Promise<UpsertSummary> {
    return this.prisma.client.transaction(async (tx) => {
      const { InflationObservation } = tx.orm.public;
      const existing = await InflationObservation.where({
        dataset: input.dataset,
        country: input.country,
      }).all();
      const plan = planObservationUpsert(existing, input.observations);
      const inserts = plan.inserts.map((observation) => ({
        ...observationFields(observation),
        source: input.source,
        dataset: input.dataset,
        country: input.country,
        coicop: observation.coicop,
        period: observation.period,
        retrievedAt: input.retrievedAt,
        publishedAt: input.publishedAt,
      }));
      for (const { id, revision, observation } of plan.revisions) {
        await InflationObservation.where({ id }).update({
          ...observationFields(observation),
          revision,
          retrievedAt: input.retrievedAt,
          publishedAt: input.publishedAt,
        });
      }

      for (let start = 0; start < inserts.length; start += INSERT_CHUNK) {
        await InflationObservation.createAll(inserts.slice(start, start + INSERT_CHUNK));
      }
      return { inserted: inserts.length, revised: plan.revisions.length, unchanged: plan.unchanged };
    });
  }

  async syncState(source: string, country: string): Promise<SyncState | null> {
    const row = await this.prisma.client.orm.public.InflationSyncState.where({ source, country }).first();
    if (!row) return null;
    return {
      source: row.source,
      country: row.country,
      lastAttemptAt: row.lastAttemptAt,
      lastSuccessAt: row.lastSuccessAt,
      lastError: row.lastError,
      latestPeriod: row.latestPeriod,
      publishedAt: row.publishedAt,
      observationCount: row.observationCount,
    };
  }

  async saveSyncState(state: SyncState): Promise<void> {
    const { InflationSyncState } = this.prisma.client.orm.public;
    const existing = await InflationSyncState.where({ source: state.source, country: state.country }).first();
    if (existing) {
      await InflationSyncState.where({ id: existing.id }).update({
        lastAttemptAt: state.lastAttemptAt,
        lastSuccessAt: state.lastSuccessAt,
        lastError: state.lastError,
        latestPeriod: state.latestPeriod,
        publishedAt: state.publishedAt,
        observationCount: state.observationCount,
      });
    } else {
      await InflationSyncState.create(state);
    }
  }

  /** Every ECOICOP code any user has mapped a category to. */
  async mappedCodes(): Promise<string[]> {
    const rows = await this.prisma.client.orm.public.InflationCategoryMapping.select('coicop').all();
    return [...new Set(rows.map((row) => row.coicop).filter((code): code is string => Boolean(code)))].sort();
  }

  /** Countries configured by users, for the scheduled sync. */
  async configuredCountries(): Promise<string[]> {
    const rows = await this.prisma.client.orm.public.ForecastSettings.select('inflationCountry').all();
    return [...new Set(rows.map((row) => row.inflationCountry.toUpperCase()))].sort();
  }
}
