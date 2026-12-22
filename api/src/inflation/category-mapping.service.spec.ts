import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PrismaService } from '../prisma/prisma.service';
import { InflationCategoryMappingService } from './category-mapping.service';
import { ParseMappingUpdatePipe } from './inflation.pipes';

function mockModel() {
  const model = {
    where: jest.fn(),
    select: jest.fn(),
    all: jest.fn(),
    first: jest.fn(),
    update: jest.fn(),
    create: jest.fn(),
    delete: jest.fn(),
  };
  model.where.mockReturnValue(model);
  model.select.mockReturnValue(model);
  return model;
}

describe('InflationCategoryMappingService', () => {
  const Category = mockModel();
  const InflationCategoryMapping = mockModel();
  let service: InflationCategoryMappingService;

  beforeEach(async () => {
    jest.clearAllMocks();
    for (const model of [Category, InflationCategoryMapping]) {
      model.where.mockReturnValue(model);
      model.select.mockReturnValue(model);
    }
    const module = await Test.createTestingModule({
      providers: [
        InflationCategoryMappingService,
        { provide: PrismaService, useValue: { client: { orm: { public: { Category, InflationCategoryMapping } } } } },
      ],
    }).compile();
    service = module.get(InflationCategoryMappingService);
  });

  it('lists defaults merged with the user’s own mappings, scoped to the user', async () => {
    Category.all.mockResolvedValue([{ name: 'GROCERIES' }, { name: 'PETS' }]);
    InflationCategoryMapping.all.mockResolvedValue([{ categoryName: 'PETS', coicop: 'CP09', excluded: false }]);

    const list = await service.list('user-1');

    expect(Category.where).toHaveBeenCalledWith({ userId: 'user-1' });
    expect(InflationCategoryMapping.where).toHaveBeenCalledWith({ userId: 'user-1' });
    expect(list).toEqual([
      { category: 'GROCERIES', coicop: 'CP01', excluded: false, source: 'DEFAULT' },
      { category: 'PETS', coicop: 'CP09', excluded: false, source: 'USER' },
    ]);
  });

  it('(30) refuses to map another user’s category', async () => {
    Category.first.mockResolvedValue(null);
    await expect(service.update('user-2', 'groceries', { coicop: 'CP01', excluded: false })).rejects.toBeInstanceOf(NotFoundException);
    expect(Category.where).toHaveBeenCalledWith({ userId: 'user-2', name: 'GROCERIES' });
    expect(InflationCategoryMapping.create).not.toHaveBeenCalled();
  });

  it('creates or updates the user’s mapping', async () => {
    Category.first.mockResolvedValue({ id: 'c1' });
    InflationCategoryMapping.first.mockResolvedValueOnce(null).mockResolvedValueOnce({ id: 'm1' });

    await service.update('user-1', 'utilities', { coicop: 'CP0451', excluded: false });
    expect(InflationCategoryMapping.create).toHaveBeenCalledWith(
      expect.objectContaining({ userId: 'user-1', categoryName: 'UTILITIES', coicop: 'CP0451' }),
    );

    await service.update('user-1', 'utilities', { coicop: 'TOTAL', excluded: false });
    expect(InflationCategoryMapping.where).toHaveBeenCalledWith({ id: 'm1', userId: 'user-1' });
    expect(InflationCategoryMapping.update).toHaveBeenCalledWith(expect.objectContaining({ coicop: null }));
  });

  it('rejects invalid codes', async () => {
    await expect(service.update('user-1', 'x', { coicop: 'FOOD', excluded: false })).rejects.toBeInstanceOf(BadRequestException);
  });
});

describe('ParseMappingUpdatePipe', () => {
  const pipe = new ParseMappingUpdatePipe();

  it('accepts codes, TOTAL and null', () => {
    expect(pipe.transform({ coicop: 'cp01' })).toEqual({ coicop: 'CP01', excluded: false });
    expect(pipe.transform({ coicop: null, excluded: true })).toEqual({ coicop: null, excluded: true });
  });

  it('rejects malformed bodies', () => {
    expect(() => pipe.transform('nope')).toThrow(BadRequestException);
    expect(() => pipe.transform({ coicop: 'CP1' })).toThrow(BadRequestException);
    expect(() => pipe.transform({ coicop: 'CP01', excluded: 'yes' })).toThrow(BadRequestException);
  });
});
