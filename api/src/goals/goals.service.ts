import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { parseMinor } from '../forecasting/core/money';
import type { FundingRule, GoalSpec, GoalType } from '../forecasting/core/goals/goals';
import { PrismaService } from '../prisma/prisma.service';
import { assertFunding, type GoalInput, type GoalStatusInput, type GoalUpdate } from './goals.pipes';

export interface StoredGoal {
  id: string;
  name: string;
  type: GoalType;
  currency: string;
  targetAmount: string;
  allocatedAmount: string;
  targetDate: string | null;
  priority: number;
  fundingRule: FundingRule;
  monthlyContribution: string | null;
  inflationAdjusted: boolean;
  status: GoalStatusInput;
  createdAt: string;
  updatedAt: string;
}

/** The engine's view of a stored goal. */
export function toGoalSpec(goal: StoredGoal): GoalSpec {
  return {
    id: goal.id,
    name: goal.name,
    priority: goal.priority,
    targetMinor: parseMinor(goal.targetAmount),
    allocatedMinor: parseMinor(goal.allocatedAmount),
    targetMonth: goal.targetDate ? goal.targetDate.slice(0, 7) : null,
    inflationAdjusted: goal.inflationAdjusted,
    fundingRule: goal.fundingRule,
    monthlyContributionMinor: goal.monthlyContribution === null ? null : parseMinor(goal.monthlyContribution),
  };
}

function isUniqueViolation(error: unknown): boolean {
  return error instanceof Error && /unique|duplicate key/i.test(error.message);
}

/** Financial goals. Every query is scoped by userId. */
@Injectable()
export class GoalsService {
  constructor(private readonly prisma: PrismaService) {}

  private get goals() {
    return this.prisma.client.orm.public.FinancialGoal;
  }

  async list(userId: string, currency?: string): Promise<StoredGoal[]> {
    const rows = await this.goals.where(currency ? { userId, currency } : { userId }).all();
    return rows
      .map((row) => row as StoredGoal)
      .sort((a, b) => a.priority - b.priority || a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id));
  }

  async get(userId: string, id: string): Promise<StoredGoal> {
    const row = await this.goals.where({ id, userId }).first();
    if (!row) throw new NotFoundException(`Goal ${id} not found`);
    return row as StoredGoal;
  }

  async create(userId: string, input: GoalInput): Promise<StoredGoal> {
    await this.assertNameFree(userId, input.name);
    let priority = input.priority;
    if (priority === null) {
      const existing = await this.list(userId, input.currency);
      priority = Math.min(100, existing.reduce((max, goal) => Math.max(max, goal.priority), 0) + 1);
    }
    try {
      const row = await this.goals.create({ ...input, priority, userId });
      return row as StoredGoal;
    } catch (error) {
      if (isUniqueViolation(error)) throw new ConflictException(`A goal named "${input.name}" already exists`);
      throw error;
    }
  }

  async update(userId: string, id: string, update: GoalUpdate): Promise<StoredGoal> {
    const current = await this.get(userId, id);
    const merged = { ...current, ...update };
    assertFunding(merged);
    if (update.name !== undefined && update.name !== current.name) await this.assertNameFree(userId, update.name);
    try {
      await this.goals.where({ id, userId }).update({ ...update, updatedAt: new Date().toISOString() });
    } catch (error) {
      if (isUniqueViolation(error)) throw new ConflictException(`A goal named "${update.name}" already exists`);
      throw error;
    }
    return this.get(userId, id);
  }

  async remove(userId: string, id: string): Promise<void> {
    await this.get(userId, id);
    await this.goals.where({ id, userId }).delete();
  }

  private async assertNameFree(userId: string, name: string): Promise<void> {
    const existing = await this.goals.where({ userId, name }).first();
    if (existing) throw new ConflictException(`A goal named "${name}" already exists`);
  }
}
