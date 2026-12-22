import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { INFLATION_PROVIDER, type InflationProvider, type ProviderRequest } from '../src/inflation/providers/inflation-provider';

/**
 * End-to-end tests of the forecasting HTTP API: real modules, guards, pipes,
 * controllers and ORM against a throwaway Postgres (PGlite, started in
 * support/global-setup.ts) with the real migrations. Official inflation comes
 * from a fake provider, so nothing leaves the machine.
 */

const MONTHLY_3_PERCENT = Math.pow(1.03, 1 / 12) - 1;

function monthKey(date: Date): string {
  return date.toISOString().slice(0, 7);
}

function addMonths(month: string, count: number): string {
  const [year, value] = month.split('-').map(Number);
  const date = new Date(Date.UTC(year, value - 1 + count, 1));
  return monthKey(date);
}

/** Synthetic official index: 3% a year for every requested code, up to last month. */
const fakeProvider: InflationProvider = {
  source: 'TEST',
  dataset: 'prc_hicp_minr',
  supports: (country) => country === 'ES',
  async fetchObservations({ codes, since }: ProviderRequest) {
    const last = addMonths(monthKey(new Date()), -1);
    const observations = [];
    for (const coicop of codes) {
      let month = since;
      let index = 100;
      while (month <= last) {
        observations.push({ coicop, period: month, index, indexBase: 'I25', annualRate: 0.03, monthlyRate: MONTHLY_3_PERCENT, status: null });
        index *= 1 + MONTHLY_3_PERCENT;
        month = addMonths(month, 1);
      }
    }
    return { source: 'TEST', dataset: 'prc_hicp_minr', publishedAt: null, observations };
  },
};

describe('Forecasting API (e2e)', () => {
  let app: INestApplication<App>;
  let http: () => ReturnType<typeof request>;
  let owner: string;
  let stranger: string;
  const currentMonth = monthKey(new Date());

  const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

  async function register(email: string): Promise<string> {
    const response = await http().post('/auth/register').send({ email, password: 'correct-horse-9' }).expect(201);
    return response.body.access_token as string;
  }

  async function addTransaction(token: string, body: Record<string, unknown>) {
    await http().post('/transactions').set(auth(token)).send({ currency: 'EUR', ...body }).expect(201);
  }

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(INFLATION_PROVIDER)
      .useValue(fakeProvider)
      .compile();
    app = module.createNestApplication();
    await app.init();
    http = () => request(app.getHttpServer());

    owner = await register('owner@example.test');
    stranger = await register('stranger@example.test');

    // 18 months of manual history: salary, fixed rent, varying groceries and
    // restaurants. Manual months count as complete after the first one.
    const categories = (await http().get('/categories').set(auth(owner)).expect(200)).body as { id: string; name: string }[];
    const id = (name: string) => categories.find((category) => category.name === name)!.id;
    for (let offset = 18; offset >= 1; offset -= 1) {
      const month = addMonths(currentMonth, -offset);
      const wobble = (offset * 37) % 11;
      await addTransaction(owner, { date: `${month}-01`, description: 'Rent Calle Mayor', amount: 900, type: 'EXPENSE', categoryId: id('HOUSING') });
      await addTransaction(owner, { date: `${month}-25`, description: 'Acme payroll', amount: 3000, type: 'INCOME', categoryId: id('SALARY') });
      await addTransaction(owner, { date: `${month}-10`, description: `Market ${String.fromCharCode(65 + offset)}`, amount: 380 + wobble * 6, type: 'EXPENSE', categoryId: id('GROCERIES') });
      await addTransaction(owner, { date: `${month}-18`, description: `Bistro ${String.fromCharCode(65 + offset)}`, amount: 120 + wobble * 9, type: 'EXPENSE', categoryId: id('RESTAURANTS') });
    }
  });

  afterAll(async () => {
    await app?.close();
  });

  describe('authentication and validation', () => {
    it('rejects requests without a token', async () => {
      await http().get('/forecast/latest?currency=EUR').expect(401);
      await http().post('/forecast/simulate').send({ currency: 'EUR' }).expect(401);
      await http().get('/financial-goals').expect(401);
    });

    it('rejects unsupported horizons, malformed bodies and currencies without official inflation', async () => {
      await http().get('/forecast/latest?currency=EUR&horizon=7').set(auth(owner)).expect(400);
      await http().post('/forecast/simulate').set(auth(owner)).send({ currency: 'EUR', simulations: 5 }).expect(400);
      await http().post('/financial-goals').set(auth(owner)).send({ name: 'x', currency: 'EUR', targetAmount: '-1' }).expect(400);
      const uah = await http().get('/forecast/latest?currency=UAH').set(auth(owner)).expect(422);
      expect(uah.body.message).toMatch(/only currencies with official inflation/);
    });
  });

  describe('inflation', () => {
    it('lists EUR as supported and syncs official data through the provider', async () => {
      const currencies = await http().get('/inflation/currencies').set(auth(owner)).expect(200);
      expect(currencies.body).toEqual([expect.objectContaining({ currency: 'EUR', supported: true, country: 'ES' })]);
      const personal = await http().get('/inflation/personal?currency=EUR').set(auth(owner)).expect(200);
      expect(personal.body.latest.officialYearOverYear).toBeCloseTo(0.03, 4);
      expect(personal.body.latest.yearOverYear).toBeCloseTo(0.03, 4);
    });
  });

  describe('forecast runs', () => {
    let runId: string;

    it('(24, 31) computes, stores and reuses a run; new data makes a new run and the old one stale', async () => {
      const first = await http().get('/forecast/latest?currency=EUR&horizon=12').set(auth(owner)).expect(200);
      runId = first.body.id;
      expect(first.body).toMatchObject({ status: 'COMPLETED', fresh: true, horizon: 12 });
      expect(first.body.months).toHaveLength(12);
      expect(first.body.firstMonth).toBe(addMonths(currentMonth, 1));
      // (12) Fixed rent stays at its contract amount under 3% inflation.
      for (const month of first.body.months) {
        expect(month.categories.find((row: { category: string }) => row.category === 'HOUSING').fixed).toBe(900);
      }

      const again = await http().get('/forecast/latest?currency=EUR&horizon=12').set(auth(owner)).expect(200);
      expect(again.body.id).toBe(runId);
      expect(again.body.months).toEqual(first.body.months);

      const stored = await http().get(`/forecast/${runId}`).set(auth(owner)).expect(200);
      expect(stored.body.months).toEqual(first.body.months);
      const accuracy = await http().get(`/forecast/${runId}/accuracy`).set(auth(owner)).expect(200);
      expect(accuracy.body.some((row: { selected: boolean }) => row.selected)).toBe(true);

      await addTransaction(owner, { date: `${addMonths(currentMonth, -1)}-20`, description: 'Hardware store', amount: 75, type: 'EXPENSE' });
      const changed = await http().get('/forecast/latest?currency=EUR&horizon=12').set(auth(owner)).expect(200);
      expect(changed.body.id).not.toBe(runId);
      const runs = await http().get('/forecast/runs?currency=EUR').set(auth(owner)).expect(200);
      expect(runs.body.find((run: { id: string }) => run.id === runId).status).toBe('STALE');
      runId = changed.body.id;
    });

    it('(30) never shows one user’s run to another', async () => {
      await http().get(`/forecast/${runId}`).set(auth(stranger)).expect(404);
      await http().get(`/forecast/${runId}/accuracy`).set(auth(stranger)).expect(404);
      const runs = await http().get('/forecast/runs').set(auth(stranger)).expect(200);
      expect(runs.body).toEqual([]);
    });

    it('(29) compares a scenario without changing stored data', async () => {
      const before = await http().get('/forecast/latest?currency=EUR&horizon=12').set(auth(owner)).expect(200);
      const comparison = await http()
        .post('/forecast/scenarios/compare')
        .set(auth(owner))
        .send({ currency: 'EUR', horizon: 12, overrides: [{ type: 'INFLATION', annualRate: 0.08 }] })
        .expect(200);
      expect(comparison.body.totalExpensesDifference).toBeGreaterThan(0);
      expect(comparison.body.totalSavingsDifference).toBeLessThan(0);
      const after = await http().get('/forecast/latest?currency=EUR&horizon=12').set(auth(owner)).expect(200);
      expect(after.body.id).toBe(before.body.id);
    });

    it('stores one run when latest and simulate race for new inputs', async () => {
      const [latest, simulated] = await Promise.all([
        http().get('/forecast/latest?currency=EUR&horizon=24').set(auth(owner)),
        http().post('/forecast/simulate').set(auth(owner)).send({ currency: 'EUR', horizon: 24 }),
      ]);
      expect(latest.status).toBe(200);
      expect(simulated.status).toBe(200);
      expect(latest.body.status).toBe('COMPLETED');
      expect(simulated.body.runId).toBe(latest.body.id);
    });
  });

  describe('simulations', () => {
    it('(25–27) returns ordered percentiles, probabilities in [0, 1], and identical results for identical requests', async () => {
      const body = { currency: 'EUR', horizon: 12, simulations: 2000, seed: 7 };
      const first = await http().post('/forecast/simulate').set(auth(owner)).send(body).expect(200);
      const second = await http().post('/forecast/simulate').set(auth(owner)).send(body).expect(200);
      expect(second.body).toEqual(first.body);
      expect(first.body).toMatchObject({ simulations: 2000, seed: 7 });
      expect(['CALIBRATED', 'INDICATIVE']).toContain(first.body.quality);
      for (const month of first.body.months) {
        const q = month.accumulatedSavings;
        expect(q.p5).toBeLessThanOrEqual(q.p10);
        expect(q.p10).toBeLessThanOrEqual(q.p50);
        expect(q.p50).toBeLessThanOrEqual(q.p90);
        expect(q.p90).toBeLessThanOrEqual(q.p95);
        expect(month.probabilityNegativeCashFlow).toBeGreaterThanOrEqual(0);
        expect(month.probabilityNegativeCashFlow).toBeLessThanOrEqual(1);
      }
      expect(first.body.scenarios.pessimistic).toHaveLength(12);
    });
  });

  describe('financial goals', () => {
    let goalId: string;

    it('creates goals and predicts them together with probabilities in [0, 1]', async () => {
      const created = await http()
        .post('/financial-goals')
        .set(auth(owner))
        .send({ name: 'Emergency fund', type: 'EMERGENCY_FUND', currency: 'EUR', targetAmount: '6000', targetDate: `${addMonths(currentMonth, 12)}-28` })
        .expect(201);
      goalId = created.body.id;
      expect(created.body).toMatchObject({ priority: 1, status: 'ACTIVE', inflationAdjusted: true, targetAmount: 6000 });
      await http()
        .post('/financial-goals')
        .set(auth(owner))
        .send({ name: 'Emergency fund', currency: 'EUR', targetAmount: '1' })
        .expect(409);

      const predictions = await http().get('/financial-goals/predictions?currency=EUR').set(auth(owner)).expect(200);
      expect(predictions.body).toHaveLength(1);
      const [prediction] = predictions.body;
      expect(prediction.goalId).toBe(goalId);
      expect(prediction.probability).toBeGreaterThanOrEqual(0);
      expect(prediction.probability).toBeLessThanOrEqual(1);
      // About €1,500 a month of surplus: €6,000 is funded within a few months.
      expect(prediction.status).toBe('ON_TRACK');
      expect(prediction.expectedCompletionMonth).not.toBeNull();

      const single = await http().get(`/financial-goals/${goalId}/prediction`).set(auth(owner)).expect(200);
      expect(single.body).toEqual(prediction);
    });

    it('(30) keeps goals private and validates updates', async () => {
      await http().get(`/financial-goals/${goalId}`).set(auth(stranger)).expect(404);
      await http().get(`/financial-goals/${goalId}/prediction`).set(auth(stranger)).expect(404);
      await http().patch(`/financial-goals/${goalId}`).set(auth(stranger)).send({ status: 'PAUSED' }).expect(404);
      await http().delete(`/financial-goals/${goalId}`).set(auth(stranger)).expect(404);
      await http().patch(`/financial-goals/${goalId}`).set(auth(owner)).send({ fundingRule: 'FIXED' }).expect(400);

      const paused = await http().patch(`/financial-goals/${goalId}`).set(auth(owner)).send({ status: 'PAUSED' }).expect(200);
      expect(paused.body.status).toBe('PAUSED');
      await http().get(`/financial-goals/${goalId}/prediction`).set(auth(owner)).expect(422);

      await http().delete(`/financial-goals/${goalId}`).set(auth(owner)).expect(204);
      await http().get(`/financial-goals/${goalId}`).set(auth(owner)).expect(404);
    });
  });

  describe('recurring payments', () => {
    it('detects rent and salary and lets the owner confirm them', async () => {
      const patterns = await http().get('/recurring-transactions?currency=EUR').set(auth(owner)).expect(200);
      const rent = patterns.body.find((row: { category: string }) => row.category === 'HOUSING');
      expect(rent).toMatchObject({ frequency: 'MONTHLY', amountType: 'FIXED', expectedAmount: 900 });
      expect(patterns.body.some((row: { salaryLike: boolean }) => row.salaryLike)).toBe(true);
      await http().patch(`/recurring-transactions/${rent.key}`).set(auth(stranger)).send({ status: 'CONFIRMED' }).expect(404);
      const confirmed = await http().patch(`/recurring-transactions/${rent.key}`).set(auth(owner)).send({ status: 'CONFIRMED' }).expect(200);
      expect(confirmed.body.status).toBe('CONFIRMED');
    });
  });
});
