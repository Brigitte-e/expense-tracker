#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/1fd5d0269c5f22aca587d57756440c19bf8545202dffc4fddc0f26b65db76631/contract';
import endContract from '../../snapshots/1fd5d0269c5f22aca587d57756440c19bf8545202dffc4fddc0f26b65db76631/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/4ad2b5fed484dad4c30d0a852161910a1add50cc5c0f95605faa8ab6add5e23c/contract';
import startContract from '../../snapshots/4ad2b5fed484dad4c30d0a852161910a1add50cc5c0f95605faa8ab6add5e23c/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  col,
  fn,
  lit,
  primaryKey,
  sql,
} from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'financial_goal_predictions',
        columns: [
          col('createdAt', 'timestamptz', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-string@1' },
          }),
          col('expectedCompletionMonth', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('goalId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('goalsKey', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('probability', 'float8', { codecRef: { codecId: 'pg/float8@1' } }),
          col('result', 'jsonb', { notNull: true, codecRef: { codecId: 'pg/jsonb@1' } }),
          col('runId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('status', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'financial_goals',
        columns: [
          col('allocatedAmount', 'numeric(19,4)', {
            notNull: true,
            codecRef: { codecId: 'pg/numeric@1', typeParams: { precision: 19, scale: 4 } },
          }),
          col('createdAt', 'timestamptz', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-string@1' },
          }),
          col('currency', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('fundingRule', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('inflationAdjusted', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('monthlyContribution', 'numeric(19,4)', {
            codecRef: { codecId: 'pg/numeric@1', typeParams: { precision: 19, scale: 4 } },
          }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('priority', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('status', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('targetAmount', 'numeric(19,4)', {
            notNull: true,
            codecRef: { codecId: 'pg/numeric@1', typeParams: { precision: 19, scale: 4 } },
          }),
          col('targetDate', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('type', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('updatedAt', 'timestamptz', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-string@1' },
          }),
          col('userId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'forecast_simulations',
        columns: [
          col('createdAt', 'timestamptz', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-string@1' },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('quality', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('residualMonths', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('result', 'jsonb', { notNull: true, codecRef: { codecId: 'pg/jsonb@1' } }),
          col('runId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('seed', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('settingsKey', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('simulations', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.addUnique({
        schema: 'public',
        table: 'financial_goal_predictions',
        constraint: 'financial_goal_predictions_identity_key',
        columns: ['goalId', 'runId', 'goalsKey'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'financial_goals',
        constraint: 'financial_goals_userId_name_key',
        columns: ['userId', 'name'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'forecast_simulations',
        constraint: 'forecast_simulations_identity_key',
        columns: ['runId', 'settingsKey'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'financial_goal_predictions',
        index: 'financial_goal_predictions_goalId_idx_8733343e',
        columns: ['goalId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'financial_goal_predictions',
        index: 'financial_goal_predictions_runId_idx_a6016437',
        columns: ['runId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'financial_goals',
        index: 'financial_goals_userId_currency_idx_65df6407',
        columns: ['userId', 'currency'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'financial_goals',
        index: 'financial_goals_userId_idx_a489d58a',
        columns: ['userId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'forecast_simulations',
        index: 'forecast_simulations_runId_idx_a6016437',
        columns: ['runId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'financial_goal_predictions',
        foreignKey: {
          name: 'financial_goal_predictions_goalId_fkey',
          columns: ['goalId'],
          references: { schema: 'public', table: 'financial_goals', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'financial_goal_predictions',
        foreignKey: {
          name: 'financial_goal_predictions_runId_fkey',
          columns: ['runId'],
          references: { schema: 'public', table: 'forecast_runs', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'financial_goals',
        foreignKey: {
          name: 'financial_goals_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'forecast_simulations',
        foreignKey: {
          name: 'forecast_simulations_runId_fkey',
          columns: ['runId'],
          references: { schema: 'public', table: 'forecast_runs', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
