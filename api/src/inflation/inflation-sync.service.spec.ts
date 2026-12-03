import type { PriceObservation } from '../forecasting/core/inflation/price-series';
import {
  planObservationUpsert,
  type InflationRepository,
  type StoredObservation,
  type SyncState,
} from './inflation.repository';
import { InflationSyncService, isStale } from './inflation-sync.service';
import type { InflationProvider, ProviderResult } from './providers/inflation-provider';

function obs(coicop: string, period: string, index: number): PriceObservation {
  return { coicop, period, index, indexBase: 'I25', annualRate: 0.02, monthlyRate: 0.001, status: null };
}

/** An in-memory repository that applies the same upsert plan as the real one. */
class MemoryRepository {
  rows: StoredObservation[] = [];
  state: SyncState | null = null;
  private nextId = 1;

  async observations(): Promise<PriceObservation[]> {
    return this.rows.map((row) => ({
      coicop: row.coicop,
      period: row.period,
      index: row.indexValue,
      indexBase: row.indexBase,
      annualRate: row.annualRate,
      monthlyRate: row.monthlyRate,
      status: row.status,
      revision: row.revision,
    }));
  }

  async upsertObservations(input: { observations: readonly PriceObservation[] }) {
    const plan = planObservationUpsert(this.rows, input.observations);
    for (const observation of plan.inserts) {
      this.rows.push({
        id: String(this.nextId++),
        coicop: observation.coicop,
        period: observation.period,
        indexValue: observation.index,
        indexBase: observation.indexBase,
        annualRate: observation.annualRate,
        monthlyRate: observation.monthlyRate,
        status: observation.status,
        revision: 1,
      });
    }
    for (const revision of plan.revisions) {
      const row = this.rows.find((r) => r.id === revision.id)!;
      Object.assign(row, { indexValue: revision.observation.index, status: revision.observation.status, revision: revision.revision });
    }
    return { inserted: plan.inserts.length, revised: plan.revisions.length, unchanged: plan.unchanged };
  }

  async syncState() {
    return this.state;
  }

  async saveSyncState(state: SyncState) {
    this.state = state;
  }

  async mappedCodes() {
    return ['CP0451'];
  }

  async configuredCountries() {
    return ['ES'];
  }
}

function provider(fetchObservations: InflationProvider['fetchObservations']): InflationProvider {
  return {
    source: 'EUROSTAT',
    dataset: 'prc_hicp_minr',
    supports: (country) => country !== 'UA',
    fetchObservations,
  };
}

function result(observations: PriceObservation[]): ProviderResult {
  return { source: 'EUROSTAT', dataset: 'prc_hicp_minr', publishedAt: '2026-12-01T11:00:00+0100', observations };
}

const now = new Date('2026-12-02T08:00:00Z');

describe('InflationSyncService', () => {
  it('(23) is idempotent: syncing identical data twice writes nothing the second time', async () => {
    const repository = new MemoryRepository();
    const fetch = jest.fn().mockResolvedValue(result([obs('TOTAL', '2026-10', 105.9), obs('TOTAL', '2026-11', 105.1)]));
    const service = new InflationSyncService(provider(fetch), repository as unknown as InflationRepository);

    const first = await service.sync('ES', now);
    const second = await service.sync('ES', now);

    expect(first).toMatchObject({ outcome: 'UPDATED', inserted: 2, revised: 0 });
    expect(second).toMatchObject({ outcome: 'UNCHANGED', inserted: 0, revised: 0 });
    expect(repository.rows).toHaveLength(2);
    expect(second.status).toMatchObject({ latestPeriod: '2026-11', observationCount: 2, stale: false });
    expect(fetch.mock.calls[0][0].codes).toEqual(expect.arrayContaining(['TOTAL', 'CP01', 'CP13', 'CP0451']));
  });

  it('stores revised observations as a new revision', async () => {
    const repository = new MemoryRepository();
    const fetch = jest
      .fn()
      .mockResolvedValueOnce(result([{ ...obs('TOTAL', '2026-11', 105.1), status: 'e' }]))
      .mockResolvedValueOnce(result([obs('TOTAL', '2026-11', 105.2)]));
    const service = new InflationSyncService(provider(fetch), repository as unknown as InflationRepository);

    await service.sync('ES', now);
    const revised = await service.sync('ES', now);

    expect(revised).toMatchObject({ outcome: 'UPDATED', revised: 1 });
    expect(repository.rows[0]).toMatchObject({ indexValue: 105.2, status: null, revision: 2 });
  });

  it('(22) keeps cached observations when the provider is down', async () => {
    const repository = new MemoryRepository();
    const fetch = jest
      .fn()
      .mockResolvedValueOnce(result([obs('TOTAL', '2026-11', 105.1)]))
      .mockRejectedValueOnce(new Error('HTTP 503'));
    const service = new InflationSyncService(provider(fetch), repository as unknown as InflationRepository);

    await service.sync('ES', now);
    const failed = await service.sync('ES', new Date('2026-12-03T08:00:00Z'));

    expect(failed).toMatchObject({ outcome: 'FAILED', error: 'HTTP 503' });
    expect(repository.rows).toHaveLength(1);
    expect(failed.status).toMatchObject({
      lastError: 'HTTP 503',
      lastSuccessAt: now.toISOString(),
      latestPeriod: '2026-11',
      observationCount: 1,
    });
  });

  it('shares one run between concurrent syncs of the same country', async () => {
    const repository = new MemoryRepository();
    const fetch = jest.fn().mockResolvedValue(result([obs('TOTAL', '2026-11', 105.1)]));
    const service = new InflationSyncService(provider(fetch), repository as unknown as InflationRepository);
    await Promise.all([service.sync('ES', now), service.sync('es', now)]);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('reports unsupported countries without calling the provider', async () => {
    const fetch = jest.fn();
    const service = new InflationSyncService(provider(fetch), new MemoryRepository() as unknown as InflationRepository);
    await expect(service.sync('UA', now)).resolves.toMatchObject({ outcome: 'UNSUPPORTED' });
    expect(fetch).not.toHaveBeenCalled();
  });

  it('waits for a first sync when nothing is stored, but refreshes stale data in the background', async () => {
    const repository = new MemoryRepository();
    const fetch = jest.fn().mockResolvedValue(result([obs('TOTAL', '2026-05', 100)]));
    const service = new InflationSyncService(provider(fetch), repository as unknown as InflationRepository);

    const first = await service.ensureFresh('ES', now);
    expect(first).toMatchObject({ observationCount: 1, stale: true });
    expect(fetch).toHaveBeenCalledTimes(1);

    // Within 12 hours of the last attempt: no new request.
    await service.ensureFresh('ES', new Date(now.getTime() + 60 * 60 * 1000));
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('flags data older than the publication lag as stale', () => {
    expect(isStale('2026-10', now)).toBe(false);
    expect(isStale('2026-09', now)).toBe(true);
    expect(isStale(null, now)).toBe(true);
  });
});
