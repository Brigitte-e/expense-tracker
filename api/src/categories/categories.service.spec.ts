import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../prisma/prisma.service';
import { CategoriesService } from './categories.service';

const userId = 'user-1';

function mockModel() {
  const model = {
    where: jest.fn(),
    include: jest.fn(),
    first: jest.fn(),
    all: jest.fn(),
    create: jest.fn(),
    createAll: jest.fn(),
    delete: jest.fn(),
  };
  model.where.mockReturnValue(model);
  model.include.mockReturnValue(model);
  return model;
}

describe('CategoriesService', () => {
  let service: CategoriesService;
  const Category = mockModel();
  const CategoryRule = mockModel();
  const orm = { public: { Category, CategoryRule } };

  const restaurants = {
    id: '22222222-2222-4222-8222-222222222222',
    name: 'RESTAURANTS',
  };
  const starbucksRule = {
    id: 'rule-1',
    pattern: 'STARBUCKS',
    categoryId: restaurants.id,
    priority: 0,
    category: { name: 'RESTAURANTS' },
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    Category.all.mockReset().mockResolvedValue([]);
    Category.where.mockReturnValue(Category);
    CategoryRule.where.mockReturnValue(CategoryRule);
    CategoryRule.all.mockResolvedValue([]);
    CategoryRule.include.mockReturnValue(CategoryRule);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CategoriesService,
        {
          provide: PrismaService,
          useValue: {
            client: {
              orm,
              transaction: (run: (tx: unknown) => unknown) => run({ orm }),
            },
          },
        },
      ],
    }).compile();

    service = module.get(CategoriesService);
  });

  it('matches descriptions with the rules of the user', async () => {
    CategoryRule.all.mockResolvedValue([
      { ...starbucksRule, category: { name: 'COFFEE AND CAKE' } },
    ]);

    const categoryOf = await service.loadMatcher(userId);

    expect(categoryOf('Starbucks Rambla')).toBe('COFFEE AND CAKE');
    expect(categoryOf('UNKNOWN CAFE')).toBe('OTHER');
    expect(CategoryRule.where).toHaveBeenCalledWith({ userId });
  });

  it('puts the category the user chose before the rules', async () => {
    const other = { id: 'cat-other', name: 'OTHER' };
    Category.all.mockResolvedValue([restaurants, other]);
    CategoryRule.all.mockResolvedValue([starbucksRule]);

    const categoryOf = await service.loadMatcher(userId);

    expect(categoryOf('Starbucks', other.id)).toBe('OTHER');
    expect(categoryOf('Unknown', restaurants.id)).toBe('RESTAURANTS');
    expect(categoryOf('Starbucks', null)).toBe('RESTAURANTS');
    expect(Category.where).toHaveBeenCalledWith({ userId });
  });

  it("only accepts the user's own categories", async () => {
    Category.first.mockResolvedValueOnce(restaurants);
    await service.assertOwned(userId, restaurants.id);
    expect(Category.where).toHaveBeenCalledWith({ id: restaurants.id, userId });

    Category.first.mockResolvedValueOnce(null);
    await expect(
      service.assertOwned(userId, restaurants.id),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('lists categories with their rules, OTHER last', async () => {
    Category.all.mockResolvedValue([
      { id: 'cat-other', name: 'OTHER' },
      { id: 'cat-travel', name: 'TRAVEL' },
      restaurants,
    ]);
    CategoryRule.all.mockResolvedValue([starbucksRule]);

    await expect(service.findAll(userId)).resolves.toEqual([
      {
        ...restaurants,
        rules: [{ id: 'rule-1', pattern: 'STARBUCKS', priority: 0 }],
      },
      { id: 'cat-travel', name: 'TRAVEL', rules: [] },
      { id: 'cat-other', name: 'OTHER', rules: [] },
    ]);
    expect(Category.where).toHaveBeenCalledWith({ userId });
    expect(CategoryRule.where).toHaveBeenCalledWith({ userId });
  });

  describe('addFromStatement', () => {
    const transaction = (description: string, category?: string) => ({
      date: new Date('2026-08-20T10:00:00.000Z'),
      description,
      amount: 1,
      currency: 'UAH',
      type: 'EXPENSE' as const,
      ...(category !== undefined && { category }),
    });

    it('does nothing for a statement without categories', async () => {
      await service.addFromStatement(userId, [transaction('LIDL')]);
      expect(Category.createAll).not.toHaveBeenCalled();
      expect(CategoryRule.createAll).not.toHaveBeenCalled();
    });

    it('adds only the categories the user lacks, with rules', async () => {
      Category.all
        .mockResolvedValueOnce([restaurants])
        .mockResolvedValueOnce([
          restaurants,
          { id: 'cat-new', name: 'TRAVEL' },
        ]);

      await service.addFromStatement(userId, [
        transaction('Hotel', 'Travel'),
        transaction('Hotel', ' travel '),
        transaction('Pizza', 'Restaurants'),
      ]);

      expect(Category.createAll).toHaveBeenCalledWith([
        { name: 'TRAVEL', userId },
      ]);
      expect(CategoryRule.createAll).toHaveBeenCalledWith([
        { pattern: 'HOTEL', categoryId: 'cat-new', priority: -1, userId },
        { pattern: 'PIZZA', categoryId: restaurants.id, priority: -1, userId },
      ]);
    });

    it.each([undefined, '', '   '])(
      'shows a transaction whose category is %p under OTHER',
      async (category) => {
        await service.addFromStatement(userId, [
          transaction('Corner shop', category),
        ]);

        expect(Category.createAll).not.toHaveBeenCalled();
        expect(CategoryRule.createAll).not.toHaveBeenCalled();
        const categoryOf = await service.loadMatcher(userId);
        expect(categoryOf('Corner shop')).toBe('OTHER');
      },
    );

    it('leaves descriptions the user already has a rule for', async () => {
      Category.all.mockResolvedValue([
        restaurants,
        { id: 'cat-travel', name: 'TRAVEL' },
      ]);
      CategoryRule.all.mockResolvedValue([starbucksRule]);

      await service.addFromStatement(userId, [
        transaction('Starbucks Airport', 'Travel'),
      ]);

      expect(CategoryRule.createAll).not.toHaveBeenCalled();
    });

    it('adds no rule for a description in several categories', async () => {
      Category.all.mockResolvedValue([
        { id: 'cat-a', name: 'A' },
        { id: 'cat-b', name: 'B' },
      ]);

      await service.addFromStatement(userId, [
        transaction('Shop', 'A'),
        transaction('Shop', 'B'),
      ]);

      expect(CategoryRule.createAll).not.toHaveBeenCalled();
    });
  });

  it('creates a rule from a category name', async () => {
    Category.first.mockResolvedValue(restaurants);
    CategoryRule.first.mockResolvedValue(null);
    CategoryRule.create.mockResolvedValue({
      id: starbucksRule.id,
      pattern: 'STARBUCKS',
      categoryId: restaurants.id,
      priority: 0,
    });

    await expect(
      service.createRule(userId, {
        pattern: 'starbucks',
        categoryId: 'restaurants',
        priority: 0,
      }),
    ).resolves.toEqual({
      id: starbucksRule.id,
      pattern: 'STARBUCKS',
      categoryId: restaurants.id,
      category: 'RESTAURANTS',
      priority: 0,
    });

    expect(CategoryRule.create).toHaveBeenCalledWith({
      pattern: 'STARBUCKS',
      categoryId: restaurants.id,
      priority: 0,
      userId,
    });
  });

  it('creates a rule from a category UUID', async () => {
    Category.first.mockResolvedValue(restaurants);
    CategoryRule.first.mockResolvedValue(null);
    CategoryRule.create.mockResolvedValue({
      id: starbucksRule.id,
      pattern: 'STARBUCKS',
      categoryId: restaurants.id,
      priority: 5,
    });

    await service.createRule(userId, {
      pattern: 'STARBUCKS',
      categoryId: restaurants.id,
      priority: 5,
    });

    expect(Category.where).toHaveBeenCalledWith({
      id: restaurants.id,
      userId,
    });
    expect(CategoryRule.create).toHaveBeenCalledWith({
      pattern: 'STARBUCKS',
      categoryId: restaurants.id,
      priority: 5,
      userId,
    });
  });

  it('rejects an unknown category', async () => {
    Category.first.mockResolvedValue(null);

    await expect(
      service.createRule(userId, {
        pattern: 'STARBUCKS',
        categoryId: 'coffee',
        priority: 0,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects a duplicate pattern', async () => {
    Category.first.mockResolvedValue(restaurants);
    CategoryRule.first.mockResolvedValue(starbucksRule);

    await expect(
      service.createRule(userId, {
        pattern: 'STARBUCKS',
        categoryId: 'RESTAURANTS',
        priority: 0,
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('lists rules by priority', async () => {
    CategoryRule.all.mockResolvedValue([
      { ...starbucksRule, priority: 0 },
      {
        id: 'rule-2',
        pattern: 'UBER EATS',
        categoryId: restaurants.id,
        priority: 10,
        category: { name: 'RESTAURANTS' },
      },
    ]);

    await expect(service.findAllRules(userId)).resolves.toEqual([
      expect.objectContaining({ pattern: 'UBER EATS', priority: 10 }),
      expect.objectContaining({ pattern: 'STARBUCKS', priority: 0 }),
    ]);
  });

  it('deletes a rule', async () => {
    CategoryRule.first.mockResolvedValue(starbucksRule);

    await expect(service.removeRule(userId, starbucksRule.id)).resolves.toEqual(
      {
        id: starbucksRule.id,
        pattern: 'STARBUCKS',
        categoryId: restaurants.id,
        category: 'RESTAURANTS',
        priority: 0,
      },
    );
    expect(CategoryRule.delete).toHaveBeenCalled();
  });

  it('rejects deleting a missing rule', async () => {
    CategoryRule.first.mockResolvedValue(null);

    await expect(service.removeRule(userId, 'missing')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
