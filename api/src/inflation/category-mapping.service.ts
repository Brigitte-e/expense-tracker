import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import {
  isCoicopCode,
  resolveMappings,
  type CategoryMapping,
} from '../forecasting/core/inflation/mapping';
import { PrismaService } from '../prisma/prisma.service';

export interface MappingUpdate {
  coicop: string | null;
  excluded: boolean;
}

/** Which official price index each of a user's categories follows. */
@Injectable()
export class InflationCategoryMappingService {
  constructor(private readonly prisma: PrismaService) {}

  /** Mappings for the user's categories plus any extra category names given. */
  async list(userId: string, extraCategories: readonly string[] = []): Promise<CategoryMapping[]> {
    const { Category, InflationCategoryMapping } = this.prisma.client.orm.public;
    const [categories, rows] = await Promise.all([
      Category.where({ userId }).select('name').all(),
      InflationCategoryMapping.where({ userId }).select('categoryName', 'coicop', 'excluded').all(),
    ]);
    return resolveMappings([...categories.map((row) => row.name), ...extraCategories], rows);
  }

  async update(userId: string, categoryName: string, update: MappingUpdate): Promise<CategoryMapping> {
    const category = categoryName.toUpperCase();
    if (update.coicop !== null && !isCoicopCode(update.coicop)) {
      throw new BadRequestException('coicop must be TOTAL or an ECOICOP code such as CP01 or CP0451');
    }
    await this.assertOwned(userId, category);

    const { InflationCategoryMapping } = this.prisma.client.orm.public;
    const existing = await InflationCategoryMapping.where({ userId, categoryName: category }).first();
    const fields = {
      coicop: update.coicop === 'TOTAL' ? null : update.coicop,
      excluded: update.excluded,
      updatedAt: new Date().toISOString(),
    };
    if (existing) {
      await InflationCategoryMapping.where({ id: existing.id, userId }).update(fields);
    } else {
      await InflationCategoryMapping.create({ ...fields, userId, categoryName: category });
    }
    return { category, coicop: fields.coicop, excluded: fields.excluded, source: 'USER' };
  }

  /** Removes the user's mapping so the default applies again. */
  async reset(userId: string, categoryName: string): Promise<CategoryMapping> {
    const category = categoryName.toUpperCase();
    await this.assertOwned(userId, category);
    await this.prisma.client.orm.public.InflationCategoryMapping.where({
      userId,
      categoryName: category,
    }).delete();
    const [mapping] = resolveMappings([category], []);
    return mapping;
  }

  private async assertOwned(userId: string, category: string): Promise<void> {
    const row = await this.prisma.client.orm.public.Category.where({ userId, name: category }).first();
    if (!row) {
      throw new NotFoundException(`Unknown category: ${category}`);
    }
  }
}
