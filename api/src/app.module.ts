import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { AccountsModule } from './accounts/accounts.module';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { CategoriesModule } from './categories/categories.module';
import { ForecastModule } from './forecast/forecast.module';
import { GoalsModule } from './goals/goals.module';
import { ForecastingModule } from './forecasting/forecasting.module';
import { ImportsModule } from './imports/imports.module';
import { InflationModule } from './inflation/inflation.module';
import { PrismaModule } from './prisma/prisma.module';
import { RecurringModule } from './recurring/recurring.module';
import { StatisticsModule } from './statistics/statistics.module';
import { TransactionsModule } from './transactions/transactions.module';

@Module({
  imports: [
    ScheduleModule.forRoot(),
    PrismaModule,
    AuthModule,
    AccountsModule,
    TransactionsModule,
    ImportsModule,
    CategoriesModule,
    StatisticsModule,
    ForecastingModule,
    InflationModule,
    RecurringModule,
    ForecastModule,
    GoalsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
