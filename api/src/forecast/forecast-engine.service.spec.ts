import { BadRequestException } from '@nestjs/common';
import type { InflationNormalizationService } from '../inflation/inflation-normalization.service';
import type { RecurringService } from '../recurring/recurring.service';
import { ForecastEngineService } from './forecast-engine.service';

describe('ForecastEngineService', () => {
  const normalization = { context: jest.fn() };
  const recurring = { patternsFor: jest.fn() };
  const service = new ForecastEngineService(
    normalization as unknown as InflationNormalizationService,
    recurring as unknown as RecurringService,
  );

  it('limits horizons to the supported set before loading any data', async () => {
    await expect(service.compute('user-1', 'EUR', { horizon: 7 })).rejects.toBeInstanceOf(BadRequestException);
    await expect(service.compute('user-1', 'EUR', { horizon: 120 })).rejects.toBeInstanceOf(BadRequestException);
    expect(normalization.context).not.toHaveBeenCalled();
  });

  it('refuses currencies without official inflation data (via the inflation context)', async () => {
    normalization.context.mockRejectedValueOnce(new Error('UAH is not supported'));
    await expect(service.compute('user-1', 'UAH', { horizon: 12 })).rejects.toThrow('UAH is not supported');
    expect(recurring.patternsFor).not.toHaveBeenCalled();
  });
});
