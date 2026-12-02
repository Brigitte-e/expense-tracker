import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiNoContentResponse, ApiOkResponse, ApiQuery } from '@nestjs/swagger';
import type { AuthUser } from '../auth/auth-user';
import { CurrentUser } from '../auth/current-user.decorator';
import { ParseRequiredCurrencyPipe } from '../inflation/inflation.pipes';
import { ParseOptionalCurrencyPipe } from '../statistics/parse-currency.pipe';
import { GoalPredictionsService } from './goal-predictions.service';
import { CreateGoalBody, GoalDto, goalDto, GoalPredictionDto, predictionDto, UpdateGoalBody } from './goals.dto';
import { ParseCreateGoalPipe, ParseUpdateGoalPipe, type GoalInput, type GoalUpdate } from './goals.pipes';
import { GoalsService } from './goals.service';

const CURRENCY = { name: 'currency', schema: { type: 'string', pattern: '^[A-Z]{3}$' } } as const;

@Controller('financial-goals')
export class GoalsController {
  constructor(
    private readonly goals: GoalsService,
    private readonly predictions: GoalPredictionsService,
  ) {}

  @Get()
  @ApiQuery({ ...CURRENCY, required: false })
  @ApiOkResponse({ type: [GoalDto] })
  async list(
    @CurrentUser() user: AuthUser,
    @Query('currency', ParseOptionalCurrencyPipe) currency?: string,
  ): Promise<GoalDto[]> {
    return (await this.goals.list(user.id, currency)).map(goalDto);
  }

  @Post()
  @ApiOkResponse({ type: GoalDto })
  async create(@CurrentUser() user: AuthUser, @Body(ParseCreateGoalPipe) body: CreateGoalBody): Promise<GoalDto> {
    return goalDto(await this.goals.create(user.id, body as unknown as GoalInput));
  }

  /**
   * Predictions for every active goal in a currency. Goals share the same
   * surplus (in priority order), so they are always predicted together.
   */
  @Get('predictions')
  @ApiQuery({ ...CURRENCY, required: true })
  @ApiOkResponse({ type: [GoalPredictionDto] })
  async predictAll(
    @CurrentUser() user: AuthUser,
    @Query('currency', ParseRequiredCurrencyPipe) currency: string,
  ): Promise<GoalPredictionDto[]> {
    return (await this.predictions.predictAll(user.id, currency)).map(predictionDto);
  }

  @Get(':id')
  @ApiOkResponse({ type: GoalDto })
  async get(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string): Promise<GoalDto> {
    return goalDto(await this.goals.get(user.id, id));
  }

  @Patch(':id')
  @ApiOkResponse({ type: GoalDto })
  async update(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ParseUpdateGoalPipe) body: UpdateGoalBody,
  ): Promise<GoalDto> {
    return goalDto(await this.goals.update(user.id, id, body as unknown as GoalUpdate));
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiNoContentResponse()
  async remove(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string): Promise<void> {
    await this.goals.remove(user.id, id);
  }

  @Get(':id/prediction')
  @ApiOkResponse({ type: GoalPredictionDto })
  async prediction(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string): Promise<GoalPredictionDto> {
    return predictionDto(await this.predictions.predictOne(user.id, id));
  }
}
