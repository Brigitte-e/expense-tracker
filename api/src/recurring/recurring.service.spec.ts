import { BadRequestException, NotFoundException } from '@nestjs/common';
import { monthRange } from '../forecasting/core/calendar';
import { normalizeTransactions } from '../forecasting/core/normalize/normalize';
import { patternKey } from '../forecasting/core/recurring/detect';
import { tx } from '../forecasting/core/testing/fixtures';
import type { ForecastDataService } from '../forecasting/forecast-data.service';
import type { PrismaService } from '../prisma/prisma.service';
import { ParseCreateRecurringPipe, ParseUpdateRecurringPipe } from './recurring.pipes';
import { RecurringService, toPatternState } from './recurring.service';

function mockModel() {
  const model = {
    where: jest.fn(),
    all: jest.fn().mockResolvedValue([]),
    first: jest.fn().mockResolvedValue(null),
    update: jest.fn(),
    create: jest.fn(),
    delete: jest.fn(),
  };
  model.where.mockReturnValue(model);
  return model;
}

const rent = monthRange('2026-01', '2026-06').map((month) =>
  tx(`${month}-01`, 950, 'EXPENSE', { description: 'RENT ACME', merchant: 'RENT ACME', category: 'HOUSING' }),
);
const rentKey = patternKey('EUR', 'OUTFLOW', 'RENT ACME');

function setup() {
  const RecurringPattern = mockModel();
  const prisma = { client: { orm: { public: { RecurringPattern } } } } as unknown as PrismaService;
  const data = {
    load: jest.fn().mockResolvedValue({
      today: '2026-06-20',
      normalized: normalizeTransactions(rent, { timezone: 'UTC' }),
    }),
  } as unknown as ForecastDataService;
  return { service: new RecurringService(prisma, data), RecurringPattern };
}

describe('RecurringService', () => {
  it('lists detected patterns merged with the user’s decisions, scoped to the user', async () => {
    const { service, RecurringPattern } = setup();
    const patterns = await service.list('user-1', 'EUR');
    expect(RecurringPattern.where).toHaveBeenCalledWith({ userId: 'user-1' });
    expect(patterns).toHaveLength(1);
    expect(patterns[0]).toMatchObject({ key: rentKey, status: 'DETECTED', modeled: true });
    expect(await service.list('user-1', 'UAH')).toEqual([]);
  });

  it('stores a decision for a detected pattern without touching transactions', async () => {
    const { service, RecurringPattern } = setup();
    RecurringPattern.create.mockImplementation(async (row) => {
      RecurringPattern.all.mockResolvedValue([{ ...row, id: 'r1', scheduledChanges: row.scheduledChanges ?? null }]);
    });
    const result = await service.update('user-1', rentKey, { status: 'REJECTED' });
    expect(RecurringPattern.create).toHaveBeenCalledWith(
      expect.objectContaining({ userId: 'user-1', key: rentKey, status: 'REJECTED', label: 'RENT ACME', category: 'HOUSING' }),
    );
    expect(result).toMatchObject({ status: 'REJECTED', modeled: false });
  });

  it('(30) cannot change a pattern the user does not have', async () => {
    const { service, RecurringPattern } = setup();
    await expect(service.update('user-2', 'unknown-key', { status: 'CONFIRMED' })).rejects.toBeInstanceOf(NotFoundException);
    expect(RecurringPattern.create).not.toHaveBeenCalled();
    await expect(service.remove('user-2', rentKey)).rejects.toBeInstanceOf(NotFoundException);
    expect(RecurringPattern.where).toHaveBeenCalledWith({ userId: 'user-2', key: rentKey });
  });

  it('parses stored rows defensively', () => {
    const state = toPatternState({
      id: 'r1',
      key: 'k',
      currency: 'EUR',
      direction: 'OUTFLOW',
      label: 'x',
      category: 'HOUSING',
      kind: 'CONSUMPTION',
      frequency: 'MONTHLY',
      status: 'NONSENSE',
      amountType: 'WEIRD',
      amount: '950.0000',
      anchorDay: 1,
      nextDate: null,
      endDate: null,
      scheduledChanges: [{ effectiveMonth: '2027-01', amount: '1000.0000' }, { bad: true }],
      isSalary: null,
    });
    expect(state).toMatchObject({
      status: 'DETECTED',
      amountType: null,
      amountMinor: 950_0000,
      scheduledChanges: [{ effectiveMonth: '2027-01', amountMinor: 1000_0000 }],
    });
  });
});

describe('recurring pipes', () => {
  const update = new ParseUpdateRecurringPipe();
  const create = new ParseCreateRecurringPipe();

  it('accepts valid updates and normalizes amounts', () => {
    expect(update.transform({ status: 'CONFIRMED', amount: '33', scheduledChanges: [{ effectiveMonth: '2027-01', amount: 35 }] })).toEqual({
      status: 'CONFIRMED',
      amount: '33.0000',
      scheduledChanges: [{ effectiveMonth: '2027-01', amount: '35.0000' }],
    });
    expect(update.transform({ endDate: '2027-02-28' })).toEqual({ endDate: '2027-02-28' });
  });

  it('rejects malformed updates', () => {
    for (const body of [{}, { status: 'MANUAL' }, { amount: '-5' }, { endDate: '2027-02-30' }, { anchorDay: 32 }, { frequency: 'DAILY' }, 'x']) {
      expect(() => update.transform(body)).toThrow(BadRequestException);
    }
  });

  it('validates manual patterns', () => {
    const parsed = create.transform({
      label: 'Car insurance',
      currency: 'EUR',
      direction: 'OUTFLOW',
      category: 'insurance',
      frequency: 'ANNUAL',
      amount: '600',
      nextDate: '2027-03-01',
    });
    expect(parsed).toMatchObject({ category: 'INSURANCE', amount: '600.0000', endDate: null });
    expect(() => create.transform({ ...parsed, currency: 'eur' })).toThrow(BadRequestException);
    expect(() => create.transform({ ...parsed, kind: 'GIFT' })).toThrow(BadRequestException);
  });
});
