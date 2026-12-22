import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { BUILT_IN_SCENARIOS, type ScenarioDefinition } from '../forecasting/core/scenario/scenario';
import { PrismaService } from '../prisma/prisma.service';
import { toJson } from './forecast-runs.repository';
import { parseOverrides, toEngineOverride, type OverrideInput, type ScenarioInput } from './scenario.pipes';

export interface StoredScenario {
  id: string;
  name: string;
  description: string | null;
  base: 'OPTIMISTIC' | 'BASELINE' | 'PESSIMISTIC';
  overrides: OverrideInput[];
  createdAt: string;
  updatedAt: string;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Saved what-if scenarios. Scenarios never modify transactions. */
@Injectable()
export class ForecastScenariosService {
  constructor(private readonly prisma: PrismaService) {}

  private get scenarios() {
    return this.prisma.client.orm.public.ForecastScenario;
  }

  private toStored(row: {
    id: string;
    name: string;
    description: string | null;
    base: string;
    overrides: unknown;
    createdAt: string;
    updatedAt: string;
  }): StoredScenario {
    let overrides: OverrideInput[] = [];
    try {
      overrides = parseOverrides(row.overrides);
    } catch {
      overrides = []; // A stored scenario that no longer validates is applied without overrides.
    }
    return {
      id: row.id,
      name: row.name,
      description: row.description,
      base: row.base === 'OPTIMISTIC' || row.base === 'PESSIMISTIC' ? row.base : 'BASELINE',
      overrides,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }

  async list(userId: string): Promise<StoredScenario[]> {
    const rows = await this.scenarios.where({ userId }).orderBy([(row) => row.name.asc()]).all();
    return rows.map((row) => this.toStored(row));
  }

  async get(userId: string, id: string): Promise<StoredScenario> {
    const row = UUID.test(id) ? await this.scenarios.where({ id, userId }).first() : null;
    if (!row) throw new NotFoundException(`Scenario ${id} not found`);
    return this.toStored(row);
  }

  async create(userId: string, input: ScenarioInput): Promise<StoredScenario> {
    await this.assertNameFree(userId, input.name);
    const row = await this.scenarios.create({
      userId,
      name: input.name,
      description: input.description,
      base: input.base,
      overrides: toJson(input.overrides),
    });
    return this.toStored(row);
  }

  async update(userId: string, id: string, input: Partial<ScenarioInput>): Promise<StoredScenario> {
    const current = await this.get(userId, id);
    if (input.name && input.name !== current.name) await this.assertNameFree(userId, input.name);
    await this.scenarios.where({ id, userId }).update({
      name: input.name || current.name,
      description: input.description === undefined ? current.description : input.description,
      base: input.base ?? current.base,
      overrides: toJson(input.overrides ?? current.overrides),
      updatedAt: new Date().toISOString(),
    });
    return this.get(userId, id);
  }

  async remove(userId: string, id: string): Promise<void> {
    await this.get(userId, id);
    await this.scenarios.where({ id, userId }).delete();
  }

  /** A built-in key (BASELINE, OPTIMISTIC, PESSIMISTIC) or a saved scenario id. */
  async definition(userId: string, key: string | undefined): Promise<ScenarioDefinition> {
    if (!key || key === 'BASELINE') return BUILT_IN_SCENARIOS.BASELINE;
    if (key === 'OPTIMISTIC' || key === 'PESSIMISTIC') return BUILT_IN_SCENARIOS[key];
    const scenario = await this.get(userId, key);
    return {
      key: scenario.id,
      name: scenario.name,
      base: scenario.base,
      overrides: scenario.overrides.map(toEngineOverride),
    };
  }

  private async assertNameFree(userId: string, name: string): Promise<void> {
    const existing = await this.scenarios.where({ userId, name }).first();
    if (existing) throw new ConflictException(`A scenario named "${name}" already exists`);
  }
}
