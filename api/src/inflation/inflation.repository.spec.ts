import type { PrismaService } from '../prisma/prisma.service';
import { InflationRepository, planObservationUpsert } from './inflation.repository';

function setup() {
  const all = jest.fn().mockResolvedValue([
    { coicop: 'TOTAL', period: '2026-02', indexValue: 101, indexBase: 'I25', annualRate: 0.02, monthlyRate: 0.001, status: null, revision: 1 },
    { coicop: 'CP01', period: '2026-01', indexValue: 100, indexBase: 'I25', annualRate: 0.03, monthlyRate: 0.002, status: null, revision: 1 },
  ]);
  const select = jest.fn(() => ({ all }));
  const where = jest.fn(() => ({ select }));
  const prisma = { client: { orm: { public: { InflationObservation: { where } } } } };
  return { repository: new InflationRepository(prisma as unknown as PrismaService), all, where };
}

describe('InflationRepository observation cache', () => {
  it('reads once per sync version and sorts by code and period', async () => {
    const { repository, all } = setup();
    const first = await repository.cachedObservations('prc_hicp_minr', 'ES', 'v1');
    const second = await repository.cachedObservations('prc_hicp_minr', 'ES', 'v1');
    expect(all).toHaveBeenCalledTimes(1);
    expect(second).toBe(first);
    expect(first.map((row) => row.coicop)).toEqual(['CP01', 'TOTAL']);
    expect(first[0]).toMatchObject({ index: 100, annualRate: 0.03 });
  });

  it('reads again when the sync version or country changes', async () => {
    const { repository, all, where } = setup();
    await repository.cachedObservations('prc_hicp_minr', 'ES', 'v1');
    await repository.cachedObservations('prc_hicp_minr', 'ES', 'v2');
    await repository.cachedObservations('prc_hicp_minr', 'FR', 'v2');
    expect(all).toHaveBeenCalledTimes(3);
    expect(where).toHaveBeenLastCalledWith({ dataset: 'prc_hicp_minr', country: 'FR' });
  });

  it('does not keep a failed read', async () => {
    const { repository, all } = setup();
    all.mockRejectedValueOnce(new Error('connection lost'));
    await expect(repository.cachedObservations('prc_hicp_minr', 'ES', 'v1')).rejects.toThrow('connection lost');
    await expect(repository.cachedObservations('prc_hicp_minr', 'ES', 'v1')).resolves.toHaveLength(2);
    expect(all).toHaveBeenCalledTimes(2);
  });
});

describe('planObservationUpsert', () => {
  it('inserts new pairs, revises changed values and skips identical ones', () => {
    const existing = [
      { id: 'a', coicop: 'CP01', period: '2026-01', indexValue: 100, indexBase: 'I25', annualRate: 0.03, monthlyRate: null, status: null, revision: 1 },
      { id: 'b', coicop: 'CP01', period: '2026-02', indexValue: 101, indexBase: 'I25', annualRate: 0.03, monthlyRate: null, status: null, revision: 1 },
    ];
    const plan = planObservationUpsert(existing, [
      { coicop: 'CP01', period: '2026-01', index: 100, indexBase: 'I25', annualRate: 0.03, monthlyRate: null, status: null },
      { coicop: 'CP01', period: '2026-02', index: 101.2, indexBase: 'I25', annualRate: 0.031, monthlyRate: null, status: null },
      { coicop: 'CP01', period: '2026-03', index: 102, indexBase: 'I25', annualRate: 0.03, monthlyRate: null, status: null },
    ]);
    expect(plan.unchanged).toBe(1);
    expect(plan.revisions.map((row) => [row.id, row.revision])).toEqual([['b', 2]]);
    expect(plan.inserts.map((row) => row.period)).toEqual(['2026-03']);
  });
});
