import { Test, type TestingModule } from '@nestjs/testing';
import { CategoriesService } from '../categories/categories.service';
import { PrismaService } from '../prisma/prisma.service';
import { ForecastDataService } from './forecast-data.service';
import { resolveForecastSettings } from './forecast-settings';

const userId = 'user-1';

function mockModel() {
  const model = {
    where: jest.fn(),
    select: jest.fn(),
    all: jest.fn(),
    first: jest.fn(),
    update: jest.fn(),
    create: jest.fn(),
  };
  model.where.mockReturnValue(model);
  model.select.mockReturnValue(model);
  return model;
}

describe('ForecastDataService', () => {
  let service: ForecastDataService;
  const Transaction = mockModel();
  const ForecastSettings = mockModel();
  const TransactionClassificationOverride = mockModel();
  const categoriesService = { loadMatcher: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();
    for (const model of [Transaction, ForecastSettings, TransactionClassificationOverride]) {
      model.where.mockReturnValue(model);
      model.select.mockReturnValue(model);
    }
    ForecastSettings.first.mockResolvedValue(null);
    TransactionClassificationOverride.all.mockResolvedValue([]);
    categoriesService.loadMatcher.mockResolvedValue(
      (description: string, categoryId?: string | null) =>
        categoryId ?? (description.includes('Mercadona') ? 'GROCERIES' : 'OTHER'),
    );

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ForecastDataService,
        { provide: CategoriesService, useValue: categoriesService },
        {
          provide: PrismaService,
          useValue: {
            client: {
              orm: {
                public: { Transaction, ForecastSettings, TransactionClassificationOverride },
              },
            },
          },
        },
      ],
    }).compile();

    service = module.get(ForecastDataService);
  });

  it('scopes every query to the user', async () => {
    Transaction.all.mockResolvedValue([]);
    await service.load(userId, new Date('2026-06-15T10:00:00Z'));
    expect(Transaction.where).toHaveBeenCalledWith({ userId });
    expect(ForecastSettings.where).toHaveBeenCalledWith({ userId });
    expect(TransactionClassificationOverride.where).toHaveBeenCalledWith({ userId });
    expect(categoriesService.loadMatcher).toHaveBeenCalledWith(userId);
  });

  it('builds a monthly dataset from stored rows, applying overrides', async () => {
    Transaction.all.mockResolvedValue([
      {
        id: 't1',
        date: '2026-04-02T12:00:00.000Z',
        description: 'Mercadona',
        merchant: null,
        amount: '50.0000',
        currency: 'EUR',
        type: 'EXPENSE',
        importId: 'i1',
        categoryId: null,
      },
      {
        id: 't2',
        date: '2026-04-29T12:00:00.000Z',
        description: 'Bizum to landlord',
        merchant: null,
        amount: '900.0000',
        currency: 'EUR',
        type: 'EXPENSE',
        importId: 'i1',
        categoryId: 'TRANSFER',
      },
    ]);
    TransactionClassificationOverride.all.mockResolvedValue([
      { transactionId: 't2', kind: 'CONSUMPTION' },
      { transactionId: 't1', kind: 'NOT_A_KIND' },
    ]);

    const dataset = await service.monthlyDataset(userId, 'EUR', new Date('2026-06-15T10:00:00Z'));

    const april = dataset.months.find((month) => month.month === '2026-04');
    expect(april?.status).toBe('COMPLETE');
    expect(april?.values?.expensesByCategory).toEqual({
      GROCERIES: 50_0000,
      TRANSFER: 900_0000,
    });
    expect(april?.values?.consumerExpensesMinor).toBe(950_0000);
  });

  describe('setOneOff', () => {
    it('stores a ONE_OFF override for the user\'s expense', async () => {
      Transaction.first.mockResolvedValue({ id: 't1', type: 'EXPENSE' });
      TransactionClassificationOverride.first.mockResolvedValue(null);
      await service.setOneOff(userId, 't1', true);
      expect(Transaction.where).toHaveBeenCalledWith({ id: 't1', userId });
      expect(TransactionClassificationOverride.create).toHaveBeenCalledWith({
        userId,
        transactionId: 't1',
        kind: 'ONE_OFF',
      });
    });

    it('turns an existing override into ordinary spending', async () => {
      Transaction.first.mockResolvedValue({ id: 't1', type: 'EXPENSE' });
      TransactionClassificationOverride.first.mockResolvedValue({ id: 'o1' });
      await service.setOneOff(userId, 't1', false);
      expect(TransactionClassificationOverride.where).toHaveBeenLastCalledWith({ id: 'o1', userId });
      expect(TransactionClassificationOverride.update).toHaveBeenCalledWith({ kind: 'CONSUMPTION' });
      expect(TransactionClassificationOverride.create).not.toHaveBeenCalled();
    });

    it("rejects income and other users' transactions", async () => {
      Transaction.first.mockResolvedValueOnce({ id: 't1', type: 'INCOME' });
      await expect(service.setOneOff(userId, 't1', true)).rejects.toThrow('Only expenses');
      Transaction.first.mockResolvedValueOnce(null);
      await expect(service.setOneOff(userId, 't2', true)).rejects.toThrow('not found');
      expect(TransactionClassificationOverride.create).not.toHaveBeenCalled();
    });
  });
});

describe('resolveForecastSettings', () => {
  it('uses defaults when nothing is stored', () => {
    expect(resolveForecastSettings(null)).toMatchObject({
      timezone: 'Europe/Madrid',
      inflationCountry: 'ES',
      isDefault: true,
    });
  });

  it('drops malformed JSON entries and invalid timezones', () => {
    const settings = resolveForecastSettings({
      timezone: 'Mars/Olympus',
      inflationCountry: 'de',
      defaultHorizon: 24,
      manualInflation: { uah: 0.08, eur: 'high', usd: -2 },
      startingBalances: {
        eur: { amount: '1200.50', asOf: '2026-06-01' },
        uah: { amount: 'lots', asOf: '2026-06-01' },
      },
      simulations: 5000,
    });
    expect(settings).toMatchObject({
      timezone: 'Europe/Madrid',
      inflationCountry: 'DE',
      manualInflation: { UAH: 0.08 },
      startingBalances: { EUR: { amount: '1200.50', asOf: '2026-06-01' } },
      isDefault: false,
    });
  });
});
