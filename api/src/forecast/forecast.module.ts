import { Module } from '@nestjs/common';
import { ForecastingModule } from '../forecasting/forecasting.module';
import { InflationModule } from '../inflation/inflation.module';
import { RecurringModule } from '../recurring/recurring.module';
import { ForecastEngineService } from './forecast-engine.service';
import { ForecastRunsRepository } from './forecast-runs.repository';
import { ForecastScenariosService } from './forecast-scenarios.service';
import { ForecastSimulationService } from './forecast-simulation.service';
import { ForecastController } from './forecast.controller';
import { ForecastService } from './forecast.service';

@Module({
  imports: [ForecastingModule, InflationModule, RecurringModule],
  controllers: [ForecastController],
  providers: [ForecastEngineService, ForecastRunsRepository, ForecastScenariosService, ForecastService, ForecastSimulationService],
  exports: [ForecastEngineService, ForecastService, ForecastSimulationService],
})
export class ForecastModule {}
