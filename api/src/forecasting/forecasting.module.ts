import { Module } from '@nestjs/common';
import { CategoriesModule } from '../categories/categories.module';
import { ForecastDataService } from './forecast-data.service';

@Module({
  imports: [CategoriesModule],
  providers: [ForecastDataService],
  exports: [ForecastDataService],
})
export class ForecastingModule {}
