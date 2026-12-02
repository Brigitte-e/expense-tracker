import { Module } from '@nestjs/common';
import { ForecastingModule } from '../forecasting/forecasting.module';
import { InflationCategoryMappingService } from './category-mapping.service';
import { InflationController } from './inflation.controller';
import { InflationNormalizationService } from './inflation-normalization.service';
import { InflationRepository } from './inflation.repository';
import { InflationSyncService } from './inflation-sync.service';
import { EurostatInflationProvider } from './providers/eurostat.provider';
import { INFLATION_PROVIDER } from './providers/inflation-provider';

@Module({
  imports: [ForecastingModule],
  controllers: [InflationController],
  providers: [
    { provide: INFLATION_PROVIDER, useFactory: () => new EurostatInflationProvider() },
    InflationRepository,
    InflationSyncService,
    InflationCategoryMappingService,
    InflationNormalizationService,
  ],
  exports: [InflationSyncService, InflationNormalizationService, InflationRepository],
})
export class InflationModule {}
