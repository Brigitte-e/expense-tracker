import { Controller, Get, Query } from '@nestjs/common';
import { ApiOkResponse, ApiQuery } from '@nestjs/swagger';
import type { AuthUser } from '../auth/auth-user';
import { CurrentUser } from '../auth/current-user.decorator';
import type {
  CategoryStatistic,
  CurrencyStatistic,
  MonthlyCategoryStatistic,
  MonthlyStatistic,
  StatisticsSummary,
} from './interfaces/statistics.interface';
import { ParseOptionalCurrencyPipe } from './parse-currency.pipe';
import {
  CategoryStatisticDto,
  CurrencyStatisticDto,
  MonthlyCategoryStatisticDto,
  MonthlyStatisticDto,
  StatisticsSummaryDto,
} from './statistics.dto';
import { StatisticsService } from './statistics.service';

const CURRENCY_QUERY = {
  name: 'currency',
  required: false,
  description:
    'Only transactions in this currency. Without it, every currency is added together.',
  schema: { type: 'string', pattern: '^[A-Z]{3}$', example: 'UAH' },
} as const;

@Controller('statistics')
export class StatisticsController {
  constructor(private readonly statisticsService: StatisticsService) {}

  @Get('currencies')
  @ApiOkResponse({ type: [CurrencyStatisticDto] })
  currencies(@CurrentUser() user: AuthUser): Promise<CurrencyStatistic[]> {
    return this.statisticsService.currencies(user.id);
  }

  @Get('summary')
  @ApiQuery(CURRENCY_QUERY)
  @ApiOkResponse({ type: StatisticsSummaryDto })
  summary(
    @CurrentUser() user: AuthUser,
    @Query('currency', ParseOptionalCurrencyPipe) currency?: string,
  ): Promise<StatisticsSummary> {
    return this.statisticsService.summary(user.id, currency);
  }

  @Get('by-category')
  @ApiQuery(CURRENCY_QUERY)
  @ApiOkResponse({ type: [CategoryStatisticDto] })
  byCategory(
    @CurrentUser() user: AuthUser,
    @Query('currency', ParseOptionalCurrencyPipe) currency?: string,
  ): Promise<CategoryStatistic[]> {
    return this.statisticsService.byCategory(user.id, currency);
  }

  @Get('monthly')
  @ApiQuery(CURRENCY_QUERY)
  @ApiOkResponse({ type: [MonthlyStatisticDto] })
  monthly(
    @CurrentUser() user: AuthUser,
    @Query('currency', ParseOptionalCurrencyPipe) currency?: string,
  ): Promise<MonthlyStatistic[]> {
    return this.statisticsService.monthly(user.id, currency);
  }

  @Get('monthly-by-category')
  @ApiQuery(CURRENCY_QUERY)
  @ApiOkResponse({ type: [MonthlyCategoryStatisticDto] })
  monthlyByCategory(
    @CurrentUser() user: AuthUser,
    @Query('currency', ParseOptionalCurrencyPipe) currency?: string,
  ): Promise<MonthlyCategoryStatistic[]> {
    return this.statisticsService.monthlyByCategory(user.id, currency);
  }
}
