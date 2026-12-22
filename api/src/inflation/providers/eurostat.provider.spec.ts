import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildEurostatUrl, EurostatInflationProvider, toObservations } from './eurostat.provider';
import type { FetchFn } from './http';

const recorded: unknown = JSON.parse(
  readFileSync(join(__dirname, '../fixtures/eurostat-es-recorded.json'), 'utf8'),
);

function response(status: number, body: unknown = {}) {
  return { ok: status >= 200 && status < 300, status, json: async () => body };
}

describe('EurostatInflationProvider', () => {
  it('builds a request with only public parameters', () => {
    const url = buildEurostatUrl({ country: 'GR', codes: ['TOTAL', 'CP01'], since: '2015-01' });
    expect(url).toBe(
      'https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/prc_hicp_minr?format=JSON&lang=EN&geo=EL&unit=I25&unit=RCH_A&unit=RCH_M&coicop18=TOTAL&coicop18=CP01&sinceTimePeriod=2015-01',
    );
  });

  it('pivots units into one observation per category and month, rates as fractions', () => {
    const observations = toObservations(recorded);
    const totalNov = observations.find((o) => o.coicop === 'TOTAL' && o.period === '2026-11');
    expect(totalNov).toEqual({
      coicop: 'TOTAL',
      period: '2026-11',
      index: 105.13,
      indexBase: 'I25',
      annualRate: 0.041,
      monthlyRate: -0.007,
      status: 'e',
    });
    const foodNov = observations.find((o) => o.coicop === 'CP01' && o.period === '2026-11');
    // The recorded response has no CP01 value for the latest month.
    expect(foodNov).toBeUndefined();
    expect(observations.filter((o) => o.coicop === 'CP01')).toHaveLength(4);
  });

  it('retries 5xx and 429 with exponential backoff', async () => {
    const fetchFn = jest
      .fn<ReturnType<FetchFn>, Parameters<FetchFn>>()
      .mockResolvedValueOnce(response(503))
      .mockResolvedValueOnce(response(429))
      .mockResolvedValueOnce(response(200, recorded));
    const sleep = jest.fn().mockResolvedValue(undefined);
    const provider = new EurostatInflationProvider({ fetchFn, sleep, baseDelayMs: 100, retries: 3 });

    const result = await provider.fetchObservations({ country: 'ES', codes: ['TOTAL'], since: '2026-07' });

    expect(fetchFn).toHaveBeenCalledTimes(3);
    expect(sleep.mock.calls).toEqual([[100], [200]]);
    expect(result.publishedAt).toBe((recorded as { updated: string }).updated);
    expect(result.dataset).toBe('prc_hicp_minr');
  });

  it('does not retry client errors', async () => {
    const fetchFn = jest.fn<ReturnType<FetchFn>, Parameters<FetchFn>>().mockResolvedValue(response(404));
    const provider = new EurostatInflationProvider({ fetchFn, sleep: async () => undefined });
    await expect(provider.fetchObservations({ country: 'ES', codes: ['TOTAL'], since: '2026-01' })).rejects.toThrow('HTTP 404');
    expect(fetchFn).toHaveBeenCalledTimes(1);
  });

  it('gives up after the retry budget on timeouts', async () => {
    const timeout = Object.assign(new Error('timed out'), { name: 'TimeoutError' });
    const fetchFn = jest.fn<ReturnType<FetchFn>, Parameters<FetchFn>>().mockRejectedValue(timeout);
    const provider = new EurostatInflationProvider({ fetchFn, sleep: async () => undefined, retries: 2 });
    await expect(provider.fetchObservations({ country: 'ES', codes: ['TOTAL'], since: '2026-01' })).rejects.toThrow('Request timed out');
    expect(fetchFn).toHaveBeenCalledTimes(3);
  });

  it('rejects countries without an HICP', async () => {
    const provider = new EurostatInflationProvider({ fetchFn: jest.fn() });
    expect(provider.supports('UA')).toBe(false);
    expect(provider.supports('es')).toBe(true);
    await expect(provider.fetchObservations({ country: 'UA', codes: ['TOTAL'], since: '2026-01' })).rejects.toThrow();
  });
});
