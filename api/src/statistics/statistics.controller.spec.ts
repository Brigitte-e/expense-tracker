import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../prisma/prisma.service';
import { StatisticsController } from './statistics.controller';
import { StatisticsService } from './statistics.service';

const user = { id: 'user-1', email: 'a@b.c' };

describe('StatisticsController', () => {
  let controller: StatisticsController;
  const statisticsService = {
    summary: jest.fn(),
    byCategory: jest.fn(),
    monthly: jest.fn(),
    monthlyByCategory: jest.fn(),
    currencies: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [StatisticsController],
      providers: [
        { provide: StatisticsService, useValue: statisticsService },
        { provide: PrismaService, useValue: {} },
      ],
    }).compile();

    controller = module.get(StatisticsController);
    jest.clearAllMocks();
  });

  it('returns the summary', async () => {
    const summary = { income: 3200, expenses: 2150, balance: 1050 };
    statisticsService.summary.mockResolvedValue(summary);
    await expect(controller.summary(user)).resolves.toEqual(summary);
    expect(statisticsService.summary).toHaveBeenCalledWith(user.id, undefined);
  });

  it('returns totals by category', async () => {
    const rows = [{ category: 'GROCERIES', amount: 450 }];
    statisticsService.byCategory.mockResolvedValue(rows);
    await expect(controller.byCategory(user)).resolves.toEqual(rows);
    expect(statisticsService.byCategory).toHaveBeenCalledWith(
      user.id,
      undefined,
    );
  });

  it('returns monthly totals', async () => {
    const rows = [{ month: '2026-06', income: 3000, expenses: 1900 }];
    statisticsService.monthly.mockResolvedValue(rows);
    await expect(controller.monthly(user)).resolves.toEqual(rows);
    expect(statisticsService.monthly).toHaveBeenCalledWith(user.id, undefined);
  });

  it('returns monthly totals by category', async () => {
    const rows = [{ month: '2026-06', category: 'GROCERIES', amount: 450 }];
    statisticsService.monthlyByCategory.mockResolvedValue(rows);
    await expect(controller.monthlyByCategory(user, 'EUR')).resolves.toEqual(
      rows,
    );
    expect(statisticsService.monthlyByCategory).toHaveBeenCalledWith(
      user.id,
      'EUR',
    );
  });

  it('returns the currencies', async () => {
    const rows = [{ currency: 'UAH', count: 40 }];
    statisticsService.currencies.mockResolvedValue(rows);
    await expect(controller.currencies(user)).resolves.toEqual(rows);
    expect(statisticsService.currencies).toHaveBeenCalledWith(user.id);
  });

  it('passes the currency on', async () => {
    statisticsService.summary.mockResolvedValue({});
    statisticsService.byCategory.mockResolvedValue([]);
    statisticsService.monthly.mockResolvedValue([]);

    await controller.summary(user, 'EUR');
    await controller.byCategory(user, 'EUR');
    await controller.monthly(user, 'EUR');

    expect(statisticsService.summary).toHaveBeenCalledWith(user.id, 'EUR');
    expect(statisticsService.byCategory).toHaveBeenCalledWith(user.id, 'EUR');
    expect(statisticsService.monthly).toHaveBeenCalledWith(user.id, 'EUR');
  });
});
