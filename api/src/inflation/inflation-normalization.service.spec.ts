import { UnprocessableEntityException } from '@nestjs/common';
import type { ForecastDataService } from '../forecasting/forecast-data.service';
import { DEFAULT_FORECAST_SETTINGS } from '../forecasting/forecast-settings';
import type { InflationCategoryMappingService } from './category-mapping.service';
import { InflationNormalizationService, officialCurrencyFor } from './inflation-normalization.service';
import type { InflationRepository } from './inflation.repository';
import type { InflationSyncService } from './inflation-sync.service';

function setup(country = 'ES') {
  const settings = { ...DEFAULT_FORECAST_SETTINGS, inflationCountry: country };
  const data = {
    loadSettings: jest.fn().mockResolvedValue(settings),
    currencies: jest.fn().mockResolvedValue([
      { currency: 'UAH', count: 900 },
      { currency: 'EUR', count: 700 },
      { currency: 'USD', count: 3 },
    ]),
    load: jest.fn().mockResolvedValue({
      settings,
      today: '2026-12-02',
      normalized: { transactions: [], stats: {} },
    }),
  };
  const sync = {
    supports: (c: string) => c !== 'UA',
    dataset: 'prc_hicp_minr',
    ensureFresh: jest.fn().mockResolvedValue({
      source: 'EUROSTAT',
      dataset: 'prc_hicp_minr',
      country,
      supported: true,
      observationCount: 1,
      latestPeriod: '2026-11',
      stale: false,
      lastError: null,
    }),
  };
  const repository = { cachedObservations: jest.fn().mockResolvedValue([]) };
  const mappings = { list: jest.fn().mockResolvedValue([]) };
  const service = new InflationNormalizationService(
    data as unknown as ForecastDataService,
    mappings as unknown as InflationCategoryMappingService,
    repository as unknown as InflationRepository,
    sync as unknown as InflationSyncService,
  );
  return { service, data, sync };
}

describe('InflationNormalizationService currency support', () => {
  it('marks only the inflation country’s currency as supported', async () => {
    const { service } = setup('ES');
    const currencies = await service.currencies('user-1');
    expect(currencies.map((c) => [c.currency, c.supported, c.country])).toEqual([
      ['UAH', false, null],
      ['EUR', true, 'ES'],
      ['USD', false, null],
    ]);
    expect(currencies[0].reason).toMatch(/No official inflation series for UAH/);
  });

  it('refuses to build an inflation context for a currency without official data', async () => {
    const { service, sync } = setup('ES');
    await expect(service.context('user-1', 'UAH')).rejects.toBeInstanceOf(UnprocessableEntityException);
    expect(sync.ensureFresh).not.toHaveBeenCalled();
  });

  it('builds the context for the supported currency', async () => {
    const { service } = setup('ES');
    const context = await service.context('user-1', 'eur');
    expect(context.currency).toBe('EUR');
    expect(context.official.country).toBe('ES');
  });

  it('follows the configured country (e.g. Poland → PLN)', async () => {
    const { service } = setup('PL');
    expect(officialCurrencyFor('PL')).toBe('PLN');
    await expect(service.context('user-1', 'EUR')).rejects.toThrow(/Supported: PLN/);
  });

  it('supports nothing when the country has no official series', async () => {
    const { service } = setup('UA');
    expect((await service.currencies('user-1')).every((c) => !c.supported)).toBe(true);
  });
});
