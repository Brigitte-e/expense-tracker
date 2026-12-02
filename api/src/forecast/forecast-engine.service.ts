import { BadRequestException, Injectable } from '@nestjs/common';
import { computePersonalInflation } from '../forecasting/core/inflation/personal';
import { parseMinor } from '../forecasting/core/money';
import {
  ALLOWED_HORIZONS,
  buildForecast,
  type ForecastResult,
} from '../forecasting/core/projection/engine';
import { DEFAULT_SCENARIOS, type InflationScenario } from '../forecasting/core/projection/inflation';
import { InflationNormalizationService } from '../inflation/inflation-normalization.service';
import { RecurringService } from '../recurring/recurring.service';

export interface ComputeOptions {
  horizon: number;
  scenario?: InflationScenario;
  salaryGrowthAnnual?: number;
  now?: Date;
}

/**
 * Runs the deterministic forecast for one user and currency. Loads data
 * through the user-scoped services and hands plain values to the pure engine.
 * Never writes transactions.
 */
@Injectable()
export class ForecastEngineService {
  constructor(
    private readonly normalization: InflationNormalizationService,
    private readonly recurring: RecurringService,
  ) {}

  async compute(userId: string, currency: string, options: ComputeOptions): Promise<ForecastResult> {
    if (!(ALLOWED_HORIZONS as readonly number[]).includes(options.horizon)) {
      throw new BadRequestException(`horizon must be one of ${ALLOWED_HORIZONS.join(', ')} months`);
    }
    // Rejects currencies without official inflation data.
    const context = await this.normalization.context(userId, currency, options.now);
    const patterns = await this.recurring.patternsFor(userId, context.transactions, context.today);

    const complete = context.dataset.months
      .filter((month) => month.status === 'COMPLETE' && month.values)
      .map((month) => ({ month: month.month, expensesByCategory: month.values!.expensesByCategory }));
    const personal = computePersonalInflation({
      months: complete,
      seriesByCategory: context.seriesByCategory,
      general: context.general.source === 'UNAVAILABLE' ? null : context.general,
    });

    const balance = context.settings.startingBalances[context.currency];
    const result = buildForecast({
      currency: context.currency,
      today: context.today,
      horizon: options.horizon,
      dataset: context.dataset,
      transactions: context.transactions,
      patterns,
      seriesByCategory: context.seriesByCategory,
      general: context.general.source === 'UNAVAILABLE' ? null : context.general,
      basketWeights: personal.weights,
      scenario: options.scenario ?? DEFAULT_SCENARIOS.BASELINE,
      startingBalance: balance ? { amountMinor: parseMinor(balance.amount), asOf: balance.asOf } : null,
      salaryGrowthAnnual: options.salaryGrowthAnnual,
    });
    result.warnings.unshift(...context.warnings);
    return result;
  }
}
