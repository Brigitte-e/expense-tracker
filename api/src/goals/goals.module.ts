import { Module } from '@nestjs/common';
import { ForecastModule } from '../forecast/forecast.module';
import { GoalPredictionsService } from './goal-predictions.service';
import { GoalsController } from './goals.controller';
import { GoalsService } from './goals.service';

@Module({
  imports: [ForecastModule],
  controllers: [GoalsController],
  providers: [GoalsService, GoalPredictionsService],
})
export class GoalsModule {}
