import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiOkResponse, ApiQuery } from '@nestjs/swagger';
import type { AuthUser } from '../auth/auth-user';
import { CurrentUser } from '../auth/current-user.decorator';
import { ForecastDataService } from '../forecasting/forecast-data.service';
import { InflationCategoryMappingService, type MappingUpdate } from './category-mapping.service';
import {
  CategoryMappingDto,
  CurrencySupportDto,
  InflationHistoryDto,
  InflationStatusDto,
  PersonalInflationDto,
  RealSpendingDto,
  SyncResultDto,
  UpdateCategoryMappingBody,
} from './inflation.dto';
import {
  toCategoryMappingDtos,
  toHistoryDto,
  toPersonalInflationDto,
  toRealSpendingDto,
} from './inflation.mapper';
import { InflationNormalizationService } from './inflation-normalization.service';
import {
  ParseCoicopListPipe,
  ParseMappingUpdatePipe,
  ParseOptionalCountryPipe,
  ParseOptionalMonthPipe,
  ParseRequiredCurrencyPipe,
} from './inflation.pipes';
import { InflationRepository } from './inflation.repository';
import { InflationSyncService } from './inflation-sync.service';

const COUNTRY_QUERY = {
  name: 'country',
  required: false,
  description: "ISO country code; defaults to the user's forecast settings (ES).",
  schema: { type: 'string', pattern: '^[A-Z]{2}$', example: 'ES' },
} as const;

const CURRENCY_QUERY = {
  name: 'currency',
  required: true,
  schema: { type: 'string', pattern: '^[A-Z]{3}$', example: 'EUR' },
} as const;

@Controller('inflation')
export class InflationController {
  constructor(
    private readonly sync: InflationSyncService,
    private readonly repository: InflationRepository,
    private readonly normalization: InflationNormalizationService,
    private readonly mappings: InflationCategoryMappingService,
    private readonly data: ForecastDataService,
  ) {}

  /** The user's currencies; only those with official inflation data can be forecast. */
  @Get('currencies')
  @ApiOkResponse({ type: [CurrencySupportDto] })
  currencies(@CurrentUser() user: AuthUser): Promise<CurrencySupportDto[]> {
    return this.normalization.currencies(user.id);
  }

  @Get('status')
  @ApiQuery(COUNTRY_QUERY)
  @ApiOkResponse({ type: InflationStatusDto })
  async status(
    @CurrentUser() user: AuthUser,
    @Query('country', ParseOptionalCountryPipe) country?: string,
  ): Promise<InflationStatusDto> {
    return this.sync.status(country ?? (await this.data.loadSettings(user.id)).inflationCountry);
  }

  /** Fetches new official statistics now. Rate-limited; sends no user data. */
  @Post('sync')
  @ApiQuery(COUNTRY_QUERY)
  @ApiOkResponse({ type: SyncResultDto })
  async syncNow(
    @CurrentUser() user: AuthUser,
    @Query('country', ParseOptionalCountryPipe) country?: string,
  ): Promise<SyncResultDto> {
    return this.sync.syncManually(country ?? (await this.data.loadSettings(user.id)).inflationCountry);
  }

  @Get('history')
  @ApiQuery(COUNTRY_QUERY)
  @ApiQuery({ name: 'codes', required: false, description: 'Comma-separated ECOICOP codes (default TOTAL and CP01–CP13)', example: 'TOTAL,CP01' })
  @ApiQuery({ name: 'from', required: false, description: 'First month, YYYY-MM (default 60 months back)', example: '2022-01' })
  @ApiOkResponse({ type: InflationHistoryDto })
  async history(
    @CurrentUser() user: AuthUser,
    @Query('country', ParseOptionalCountryPipe) country?: string,
    @Query('codes', ParseCoicopListPipe) codes?: string[],
    @Query('from', ParseOptionalMonthPipe) from?: string,
  ): Promise<InflationHistoryDto> {
    const resolved = country ?? (await this.data.loadSettings(user.id)).inflationCountry;
    const status = await this.sync.ensureFresh(resolved);
    const observations = await this.repository.cachedObservations(
      this.sync.dataset,
      resolved,
      `${status.lastSuccessAt ?? ''}|${status.observationCount}`,
    );
    return toHistoryDto({ country: resolved, status, observations, codes, from });
  }

  @Get('categories')
  @ApiQuery(CURRENCY_QUERY)
  @ApiOkResponse({ type: [CategoryMappingDto] })
  async categories(
    @CurrentUser() user: AuthUser,
    @Query('currency', ParseRequiredCurrencyPipe) currency: string,
  ): Promise<CategoryMappingDto[]> {
    const context = await this.normalization.context(user.id, currency);
    return toCategoryMappingDtos(context);
  }

  @Patch('categories/:category')
  @ApiOkResponse({ type: CategoryMappingDto })
  async updateCategory(
    @CurrentUser() user: AuthUser,
    @Param('category') category: string,
    @Body(ParseMappingUpdatePipe) body: UpdateCategoryMappingBody,
  ): Promise<Pick<CategoryMappingDto, 'category' | 'coicop' | 'excluded' | 'source'>> {
    return this.mappings.update(user.id, category, body as MappingUpdate);
  }

  @Delete('categories/:category')
  @ApiOkResponse({ type: CategoryMappingDto })
  resetCategory(
    @CurrentUser() user: AuthUser,
    @Param('category') category: string,
  ): Promise<Pick<CategoryMappingDto, 'category' | 'coicop' | 'excluded' | 'source'>> {
    return this.mappings.reset(user.id, category);
  }

  @Get('personal')
  @ApiQuery(CURRENCY_QUERY)
  @ApiOkResponse({ type: PersonalInflationDto })
  async personal(
    @CurrentUser() user: AuthUser,
    @Query('currency', ParseRequiredCurrencyPipe) currency: string,
  ): Promise<PersonalInflationDto> {
    const { context, result } = await this.normalization.personal(user.id, currency);
    return toPersonalInflationDto(context, result);
  }

  @Get('real-spending')
  @ApiQuery(CURRENCY_QUERY)
  @ApiOkResponse({ type: RealSpendingDto })
  async realSpending(
    @CurrentUser() user: AuthUser,
    @Query('currency', ParseRequiredCurrencyPipe) currency: string,
  ): Promise<RealSpendingDto> {
    return toRealSpendingDto(await this.normalization.realSpending(user.id, currency));
  }
}
