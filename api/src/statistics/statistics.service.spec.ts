import { Test, TestingModule } from '@nestjs/testing';
import { CategoriesService } from '../categories/categories.service';
import { PrismaService } from '../prisma/prisma.service';
import { StatisticsService } from './statistics.service';

const userId = 'user-1';

function mockModel() {
  const model = {
    where: jest.fn(),
    groupBy: jest.fn(),
    select: jest.fn(),
    aggregate: jest.fn(),
    all: jest.fn(),
  };
  model.where.mockReturnValue(model);
  model.groupBy.mockReturnValue(model);
  model.select.mockReturnValue(model);
  return model;
}

describe('StatisticsService', () => {
  let service: StatisticsService;
  const Transaction = mockModel();
  const categoriesService = { loadMatcher: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();
    Transaction.where.mockReturnValue(Transaction);
    Transaction.groupBy.mockReturnValue(Transaction);
    Transaction.select.mockReturnValue(Transaction);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        StatisticsService,
        { provide: CategoriesService, useValue: categoriesService },
        {
          provide: PrismaService,
          useValue: {
            client: {
              orm: {
                public: { Transaction },
              },
            },
          },
        },
      ],
    }).compile();

    service = module.get(StatisticsService);
  });

  it('summarises income, expenses, and balance', async () => {
    Transaction.aggregate
      .mockResolvedValueOnce({ total: '3200.0000' })
      .mockResolvedValueOnce({ total: '2150.0000' });

    await expect(service.summary(userId)).resolves.toEqual({
      income: 3200,
      expenses: 2150,
      balance: 1050,
    });
    expect(Transaction.where).toHaveBeenCalledWith({
      userId,
      type: 'INCOME',
    });
    expect(Transaction.where).toHaveBeenCalledWith({
      userId,
      type: 'EXPENSE',
    });
  });

  it('groups expenses by category', async () => {
    const categories: Record<string, string> = {
      Lidl: 'GROCERIES',
      Zara: 'SHOPPING',
    };
    categoriesService.loadMatcher.mockResolvedValue(
      (description: string) => categories[description] ?? 'OTHER',
    );
    Transaction.all.mockResolvedValue([
      { description: 'Unknown', amount: '5.0000' },
      { description: 'Lidl', amount: '400.0000' },
      { description: 'Zara', amount: '310.0000' },
      { description: 'Lidl', amount: '50.0000' },
    ]);

    await expect(service.byCategory(userId)).resolves.toEqual([
      { category: 'GROCERIES', amount: 450 },
      { category: 'SHOPPING', amount: 310 },
      { category: 'OTHER', amount: 5 },
    ]);
    expect(categoriesService.loadMatcher).toHaveBeenCalledWith(userId);
  });

  it('groups income and expenses by month', async () => {
    Transaction.all.mockResolvedValue([
      { date: '2026-06-10T12:00:00.000Z', type: 'INCOME', amount: '3000.0000' },
      {
        date: '2026-06-20T12:00:00.000Z',
        type: 'EXPENSE',
        amount: '1900.0000',
      },
      { date: '2026-07-05T12:00:00.000Z', type: 'INCOME', amount: '3100.0000' },
      {
        date: '2026-07-18T12:00:00.000Z',
        type: 'EXPENSE',
        amount: '2200.0000',
      },
    ]);

    await expect(service.monthly(userId)).resolves.toEqual([
      { month: '2026-06', income: 3000, expenses: 1900 },
      { month: '2026-07', income: 3100, expenses: 2200 },
    ]);
    expect(Transaction.where).toHaveBeenCalledWith({ userId });
  });
});
