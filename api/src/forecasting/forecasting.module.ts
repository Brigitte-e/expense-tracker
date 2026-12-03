import { Module } from '@nestjs/common';
import { CategoriesModule } from '../categories/categories.module';
import { ForecastDataService } from './forecast-data.service';
import { ForecastSettingsService } from './forecast-settings.service';

@Module({
  imports: [CategoriesModule],
  providers: [ForecastDataService, ForecastSettingsService],
  exports: [ForecastDataService, ForecastSettingsService],
})
export class ForecastingModule {}
