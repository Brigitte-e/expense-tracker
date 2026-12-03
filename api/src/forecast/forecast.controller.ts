import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { ApiExtraModels, ApiNoContentResponse, ApiOkResponse, ApiQuery } from '@nestjs/swagger';
import type { AuthUser } from '../auth/auth-user';
import { CurrentUser } from '../auth/current-user.decorator';
import { ForecastDataService } from '../forecasting/forecast-data.service';
import { ForecastSettingsService, type SettingsUpdate } from '../forecasting/forecast-settings.service';
import { minorToCents, roundRate } from '../forecasting/core/money';
import { ParseOptionalCurrencyPipe } from '../statistics/parse-currency.pipe';
import { ParseRequiredCurrencyPipe } from '../inflation/inflation.pipes';
import { ForecastScenariosService } from './forecast-scenarios.service';
import { ForecastSimulationService } from './forecast-simulation.service';
import { ParseSimulateBodyPipe, SimulateBody, SimulationDto, simulationDto } from './simulation.dto';
import {
  CompareBody,
  ExplanationDto,
  ForecastRunDto,
  ForecastRunListItemDto,
  ForecastSettingsDto,
  HistoryMonthDto,
  ModelEvaluationDto,
  ScenarioBody,
  ScenarioComparisonDto,
  ScenarioDto,
  SetOneOffBody,
  StartingBalanceDto,
  UpdateForecastSettingsBody,
} from './forecast.dto';
import {
  comparisonDto,
  evaluationDto,
  runListItem,
  scenarioDto,
  settingsDto,
  storedRunDto,
} from './forecast.mapper';
import { ForecastService, type RunHandle } from './forecast.service';
import { ParseCompareBodyPipe, ParseScenarioPipe, type CompareInput, type ScenarioInput } from './scenario.pipes';
import { ParseSettingsUpdatePipe } from './settings.pipes';

const HORIZONS = [1, 3, 6, 12, 24, 36, 60];

function parseHorizon(value: string | undefined): number | undefined {
  if (value === undefined || value === '') return undefined;
  const horizon = Number(value);
  if (!HORIZONS.includes(horizon)) {
    throw new BadRequestException(`horizon must be one of ${HORIZONS.join(', ')}`);
  }
  return horizon;
}

function parseScenarioKey(value: string | undefined): string | undefined {
  if (value === undefined || value === '') return undefined;
  if (value.length > 64 || !/^[A-Za-z0-9-]+$/.test(value)) {
    throw new BadRequestException('scenario must be BASELINE, OPTIMISTIC, PESSIMISTIC or a scenario id');
  }
  return value;
}

const CURRENCY_QUERY = { name: 'currency', required: true, schema: { type: 'string', pattern: '^[A-Z]{3}$', example: 'EUR' } } as const;
const HORIZON_QUERY = { name: 'horizon', required: false, schema: { type: 'integer', enum: HORIZONS } } as const;
const SCENARIO_QUERY = {
  name: 'scenario',
  required: false,
  description: 'BASELINE (default), OPTIMISTIC, PESSIMISTIC or a saved scenario id',
  schema: { type: 'string' },
} as const;

@Controller('forecast')
@ApiExtraModels(StartingBalanceDto)
export class ForecastController {
  constructor(
    private readonly forecasts: ForecastService,
    private readonly scenarios: ForecastScenariosService,
    private readonly settings: ForecastSettingsService,
    private readonly data: ForecastDataService,
    private readonly simulations: ForecastSimulationService,
  ) {}

  /** Actual monthly history with the forecast's definitions (transfers excluded, refunds netted). */
  @Get('history')
  @ApiQuery(CURRENCY_QUERY)
  @ApiOkResponse({ type: [HistoryMonthDto] })
  async history(
    @CurrentUser() user: AuthUser,
    @Query('currency', ParseRequiredCurrencyPipe) currency: string,
  ): Promise<HistoryMonthDto[]> {
    const dataset = await this.data.monthlyDataset(user.id, currency);
    return dataset.months.map(({ month, status, values }) => ({
      month,
      status,
      income: values ? minorToCents(values.incomeMinor) : null,
      expenses: values ? minorToCents(values.expensesMinor) : null,
      savings: values ? minorToCents(values.savingsMinor) : null,
      savingsRate: values?.savingsRate == null ? null : roundRate(values.savingsRate),
      netCashFlow: values ? minorToCents(values.netCashFlowMinor) : null,
    }));
  }

  /**
   * Treats an expense as a one-off purchase (true: left out of forecasts) or
   * as ordinary spending (false: never detected as one-off). Forecasts refresh
   * on their next request.
   */
  @Put('one-offs/:transactionId')
  @HttpCode(204)
  @ApiNoContentResponse()
  async setOneOff(
    @CurrentUser() user: AuthUser,
    @Param('transactionId', ParseUUIDPipe) transactionId: string,
    @Body() body: SetOneOffBody,
  ): Promise<void> {
    if (typeof body?.oneOff !== 'boolean') {
      throw new BadRequestException('oneOff must be a boolean');
    }
    await this.data.setOneOff(user.id, transactionId, body.oneOff);
  }

  @Get('settings')
  @ApiOkResponse({ type: ForecastSettingsDto })
  async getSettings(@CurrentUser() user: AuthUser): Promise<ForecastSettingsDto> {
    return settingsDto(await this.settings.get(user.id));
  }

  @Patch('settings')
  @ApiOkResponse({ type: ForecastSettingsDto })
  async updateSettings(
    @CurrentUser() user: AuthUser,
    @Body(ParseSettingsUpdatePipe) body: UpdateForecastSettingsBody,
  ): Promise<ForecastSettingsDto> {
    return settingsDto(await this.settings.update(user.id, body as SettingsUpdate));
  }

  /**
   * The newest forecast. With refresh (default) it is recomputed when any
   * input changed since it was made, and reused otherwise.
   */
  @Get('latest')
  @ApiQuery(CURRENCY_QUERY)
  @ApiQuery(HORIZON_QUERY)
  @ApiQuery(SCENARIO_QUERY)
  @ApiQuery({ name: 'refresh', required: false, schema: { type: 'boolean', default: true } })
  @ApiOkResponse({ type: ForecastRunDto })
  async latest(
    @CurrentUser() user: AuthUser,
    @Query('currency', ParseRequiredCurrencyPipe) currency: string,
    @Query('horizon') horizon?: string,
    @Query('scenario') scenario?: string,
    @Query('refresh') refresh?: string,
  ): Promise<ForecastRunDto> {
    const handle = await this.forecasts.latest(
      user.id,
      { currency, horizon: parseHorizon(horizon), scenario: parseScenarioKey(scenario) },
      refresh !== 'false',
    );
    return this.view(user.id, handle);
  }

  @Post('generate')
  @ApiQuery(CURRENCY_QUERY)
  @ApiQuery(HORIZON_QUERY)
  @ApiQuery(SCENARIO_QUERY)
  @ApiOkResponse({ type: ForecastRunDto })
  async generate(
    @CurrentUser() user: AuthUser,
    @Query('currency', ParseRequiredCurrencyPipe) currency: string,
    @Query('horizon') horizon?: string,
    @Query('scenario') scenario?: string,
  ): Promise<ForecastRunDto> {
    const handle = await this.forecasts.generate(user.id, {
      currency,
      horizon: parseHorizon(horizon),
      scenario: parseScenarioKey(scenario),
    });
    return this.view(user.id, handle);
  }

  @Get('runs')
  @ApiQuery({ name: 'currency', required: false, schema: { type: 'string', pattern: '^[A-Z]{3}$' } })
  @ApiQuery({ name: 'limit', required: false, schema: { type: 'integer', default: 20, maximum: 100 } })
  @ApiQuery({ name: 'offset', required: false, schema: { type: 'integer', default: 0 } })
  @ApiOkResponse({ type: [ForecastRunListItemDto] })
  async runs(
    @CurrentUser() user: AuthUser,
    @Query('currency', ParseOptionalCurrencyPipe) currency?: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ): Promise<ForecastRunListItemDto[]> {
    const take = limit === undefined ? 20 : Number(limit);
    const skip = offset === undefined ? 0 : Number(offset);
    if (!Number.isInteger(take) || take < 1 || take > 100 || !Number.isInteger(skip) || skip < 0) {
      throw new BadRequestException('limit must be 1–100 and offset a non-negative integer');
    }
    return (await this.forecasts.list(user.id, currency, take, skip)).map(runListItem);
  }

  @Get('scenarios')
  @ApiOkResponse({ type: [ScenarioDto] })
  async listScenarios(@CurrentUser() user: AuthUser): Promise<ScenarioDto[]> {
    return (await this.scenarios.list(user.id)).map(scenarioDto);
  }

  @Post('scenarios')
  @ApiOkResponse({ type: ScenarioDto })
  async createScenario(
    @CurrentUser() user: AuthUser,
    @Body(new ParseScenarioPipe()) body: ScenarioBody,
  ): Promise<ScenarioDto> {
    return scenarioDto(await this.scenarios.create(user.id, body as unknown as ScenarioInput));
  }

  /**
   * Monte Carlo ranges around the forecast: monthly P5–P95, probabilities of
   * negative cash flow and of falling below the minimum balance. Reproducible:
   * the same inputs and seed return the same (stored) result.
   */
  @Post('simulate')
  @HttpCode(200)
  @ApiOkResponse({ type: SimulationDto })
  async simulate(
    @CurrentUser() user: AuthUser,
    @Body(ParseSimulateBodyPipe) body: SimulateBody,
  ): Promise<SimulationDto> {
    return simulationDto(await this.simulations.simulate(user.id, body));
  }

  /** Baseline vs a saved or unsaved scenario. Nothing is stored. */
  @Post('scenarios/compare')
  @HttpCode(200)
  @ApiOkResponse({ type: ScenarioComparisonDto })
  async compare(
    @CurrentUser() user: AuthUser,
    @Body(ParseCompareBodyPipe) body: CompareBody,
  ): Promise<ScenarioComparisonDto> {
    return comparisonDto(await this.forecasts.compare(user.id, body as unknown as CompareInput));
  }

  @Patch('scenarios/:id')
  @ApiOkResponse({ type: ScenarioDto })
  async updateScenario(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ParseScenarioPipe(true)) body: ScenarioBody,
  ): Promise<ScenarioDto> {
    return scenarioDto(await this.scenarios.update(user.id, id, body as unknown as ScenarioInput));
  }

  @Delete('scenarios/:id')
  @HttpCode(204)
  @ApiNoContentResponse()
  async deleteScenario(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string): Promise<void> {
    await this.scenarios.remove(user.id, id);
  }

  @Get(':id')
  @ApiOkResponse({ type: ForecastRunDto })
  async get(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string): Promise<ForecastRunDto> {
    const run = await this.forecasts.get(user.id, id);
    return this.view(user.id, { runId: run.id, fresh: run.status === 'COMPLETED', refreshError: null });
  }

  @Get(':id/categories')
  @ApiOkResponse({ type: ForecastRunDto, description: 'The run with its category breakdown and model summaries' })
  async categories(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string): Promise<ForecastRunDto> {
    return this.get(user, id);
  }

  @Get(':id/accuracy')
  @ApiOkResponse({ type: [ModelEvaluationDto] })
  async accuracy(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string): Promise<ModelEvaluationDto[]> {
    const run = await this.forecasts.get(user.id, id);
    return (await this.forecasts.evaluations(run.id)).map(evaluationDto);
  }

  @Get(':id/explanations')
  @ApiOkResponse({ type: [ExplanationDto] })
  async explanations(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string): Promise<ExplanationDto[]> {
    const dto = await this.get(user, id);
    return [
      ...(dto.income.explanation ? [{ subject: 'INCOME', text: dto.income.explanation }] : []),
      ...dto.categories.filter((row) => row.explanation).map((row) => ({ subject: row.category, text: row.explanation })),
    ];
  }

  private async view(userId: string, handle: RunHandle): Promise<ForecastRunDto> {
    // The run lookup is scoped to the user; values are read only after it succeeds.
    const run = await this.forecasts.get(userId, handle.runId);
    const [months, categories] = await this.forecasts.values(run.id);
    return storedRunDto(run, months, categories, handle);
  }
}
