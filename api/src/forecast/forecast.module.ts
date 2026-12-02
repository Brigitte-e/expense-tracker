import { Module } from '@nestjs/common';
import { InflationModule } from '../inflation/inflation.module';
import { RecurringModule } from '../recurring/recurring.module';
import { ForecastEngineService } from './forecast-engine.service';

@Module({
  imports: [InflationModule, RecurringModule],
  providers: [ForecastEngineService],
  exports: [ForecastEngineService],
})
export class ForecastModule {}
