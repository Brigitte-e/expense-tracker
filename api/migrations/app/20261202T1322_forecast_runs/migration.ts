#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/4ad2b5fed484dad4c30d0a852161910a1add50cc5c0f95605faa8ab6add5e23c/contract';
import endContract from '../../snapshots/4ad2b5fed484dad4c30d0a852161910a1add50cc5c0f95605faa8ab6add5e23c/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/e228692b07fc9bf035130a4a5c08e7e191f6c55e463be1933fe3951646504d45/contract';
import startContract from '../../snapshots/e228692b07fc9bf035130a4a5c08e7e191f6c55e463be1933fe3951646504d45/contract.json' with { type: 'json' };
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
        table: 'forecast_category_values',
        columns: [
          col('annualInflationRate', 'float8', { codecRef: { codecId: 'pg/float8@1' } }),
          col('category', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('fixed', 'numeric(19,4)', {
            notNull: true,
            codecRef: { codecId: 'pg/numeric@1', typeParams: { precision: 19, scale: 4 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('inflationImpact', 'numeric(19,4)', {
            notNull: true,
            codecRef: { codecId: 'pg/numeric@1', typeParams: { precision: 19, scale: 4 } },
          }),
          col('intermittent', 'bool', { notNull: true, codecRef: { codecId: 'pg/bool@1' } }),
          col('month', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('oneTime', 'numeric(19,4)', {
            notNull: true,
            codecRef: { codecId: 'pg/numeric@1', typeParams: { precision: 19, scale: 4 } },
          }),
          col('runId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('total', 'numeric(19,4)', {
            notNull: true,
            codecRef: { codecId: 'pg/numeric@1', typeParams: { precision: 19, scale: 4 } },
          }),
          col('totalWithoutInflation', 'numeric(19,4)', {
            notNull: true,
            codecRef: { codecId: 'pg/numeric@1', typeParams: { precision: 19, scale: 4 } },
          }),
          col('trendImpact', 'numeric(19,4)', {
            notNull: true,
            codecRef: { codecId: 'pg/numeric@1', typeParams: { precision: 19, scale: 4 } },
          }),
          col('variableNominal', 'numeric(19,4)', {
            notNull: true,
            codecRef: { codecId: 'pg/numeric@1', typeParams: { precision: 19, scale: 4 } },
          }),
          col('variableReal', 'numeric(19,4)', {
            notNull: true,
            codecRef: { codecId: 'pg/numeric@1', typeParams: { precision: 19, scale: 4 } },
          }),
          col('variableRecurring', 'numeric(19,4)', {
            notNull: true,
            codecRef: { codecId: 'pg/numeric@1', typeParams: { precision: 19, scale: 4 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'forecast_model_evaluations',
        columns: [
          col('bias', 'float8', { codecRef: { codecId: 'pg/float8@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('label', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('mae', 'float8', { codecRef: { codecId: 'pg/float8@1' } }),
          col('mae3', 'float8', { codecRef: { codecId: 'pg/float8@1' } }),
          col('modelId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('params', 'jsonb', { codecRef: { codecId: 'pg/jsonb@1' } }),
          col('rmse', 'float8', { codecRef: { codecId: 'pg/float8@1' } }),
          col('runId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('selected', 'bool', { notNull: true, codecRef: { codecId: 'pg/bool@1' } }),
          col('selectionReason', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('series', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('validationCount', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('wape', 'float8', { codecRef: { codecId: 'pg/float8@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'forecast_monthly_values',
        columns: [
          col('accumulatedSavings', 'numeric(19,4)', {
            notNull: true,
            codecRef: { codecId: 'pg/numeric@1', typeParams: { precision: 19, scale: 4 } },
          }),
          col('expenses', 'numeric(19,4)', {
            notNull: true,
            codecRef: { codecId: 'pg/numeric@1', typeParams: { precision: 19, scale: 4 } },
          }),
          col('expensesWithoutInflation', 'numeric(19,4)', {
            notNull: true,
            codecRef: { codecId: 'pg/numeric@1', typeParams: { precision: 19, scale: 4 } },
          }),
          col('fixedExpenses', 'numeric(19,4)', {
            notNull: true,
            codecRef: { codecId: 'pg/numeric@1', typeParams: { precision: 19, scale: 4 } },
          }),
          col('fixedIncome', 'numeric(19,4)', {
            notNull: true,
            codecRef: { codecId: 'pg/numeric@1', typeParams: { precision: 19, scale: 4 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('income', 'numeric(19,4)', {
            notNull: true,
            codecRef: { codecId: 'pg/numeric@1', typeParams: { precision: 19, scale: 4 } },
          }),
          col('inflationImpact', 'numeric(19,4)', {
            notNull: true,
            codecRef: { codecId: 'pg/numeric@1', typeParams: { precision: 19, scale: 4 } },
          }),
          col('liquidBalance', 'numeric(19,4)', {
            codecRef: { codecId: 'pg/numeric@1', typeParams: { precision: 19, scale: 4 } },
          }),
          col('liquidBalanceNoInflation', 'numeric(19,4)', {
            codecRef: { codecId: 'pg/numeric@1', typeParams: { precision: 19, scale: 4 } },
          }),
          col('month', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('netCashFlow', 'numeric(19,4)', {
            notNull: true,
            codecRef: { codecId: 'pg/numeric@1', typeParams: { precision: 19, scale: 4 } },
          }),
          col('oneTimeIncome', 'numeric(19,4)', {
            notNull: true,
            codecRef: { codecId: 'pg/numeric@1', typeParams: { precision: 19, scale: 4 } },
          }),
          col('otherCashFlows', 'numeric(19,4)', {
            notNull: true,
            codecRef: { codecId: 'pg/numeric@1', typeParams: { precision: 19, scale: 4 } },
          }),
          col('personalInflation', 'float8', { codecRef: { codecId: 'pg/float8@1' } }),
          col('personalPriceLevel', 'float8', { codecRef: { codecId: 'pg/float8@1' } }),
          col('realLiquidBalance', 'numeric(19,4)', {
            codecRef: { codecId: 'pg/numeric@1', typeParams: { precision: 19, scale: 4 } },
          }),
          col('runId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('savings', 'numeric(19,4)', {
            notNull: true,
            codecRef: { codecId: 'pg/numeric@1', typeParams: { precision: 19, scale: 4 } },
          }),
          col('savingsRate', 'float8', { codecRef: { codecId: 'pg/float8@1' } }),
          col('step', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('variableExpenses', 'numeric(19,4)', {
            notNull: true,
            codecRef: { codecId: 'pg/numeric@1', typeParams: { precision: 19, scale: 4 } },
          }),
          col('variableIncome', 'numeric(19,4)', {
            notNull: true,
            codecRef: { codecId: 'pg/numeric@1', typeParams: { precision: 19, scale: 4 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'forecast_runs',
        columns: [
          col('asOf', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('completedAt', 'timestamptz', { codecRef: { codecId: 'pg/timestamptz-string@1' } }),
          col('country', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-string@1' },
          }),
          col('currency', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('dataQuality', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('error', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('fingerprint', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('firstMonth', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('horizon', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('inputs', 'jsonb', { notNull: true, codecRef: { codecId: 'pg/jsonb@1' } }),
          col('modelVersion', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('origin', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('referenceMonth', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('scenarioKey', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('scenarioName', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('status', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('summary', 'jsonb', { codecRef: { codecId: 'pg/jsonb@1' } }),
          col('trainingFrom', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('trainingMonths', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('trainingTo', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('userId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'forecast_scenarios',
        columns: [
          col('base', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-string@1' },
          }),
          col('description', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('overrides', 'jsonb', { notNull: true, codecRef: { codecId: 'pg/jsonb@1' } }),
          col('updatedAt', 'timestamptz', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-string@1' },
          }),
          col('userId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.addUnique({
        schema: 'public',
        table: 'forecast_category_values',
        constraint: 'forecast_category_values_runId_month_category_key',
        columns: ['runId', 'month', 'category'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'forecast_model_evaluations',
        constraint: 'forecast_model_evaluations_runId_series_modelId_key',
        columns: ['runId', 'series', 'modelId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'forecast_monthly_values',
        constraint: 'forecast_monthly_values_runId_month_key',
        columns: ['runId', 'month'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'forecast_runs',
        constraint: 'forecast_runs_identity_key',
        columns: ['userId', 'currency', 'scenarioKey', 'horizon', 'fingerprint'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'forecast_scenarios',
        constraint: 'forecast_scenarios_userId_name_key',
        columns: ['userId', 'name'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'forecast_category_values',
        index: 'forecast_category_values_runId_idx_a6016437',
        columns: ['runId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'forecast_model_evaluations',
        index: 'forecast_model_evaluations_runId_idx_a6016437',
        columns: ['runId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'forecast_monthly_values',
        index: 'forecast_monthly_values_runId_idx_a6016437',
        columns: ['runId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'forecast_runs',
        index: 'forecast_runs_lookup_idx',
        columns: ['userId', 'currency', 'scenarioKey', 'createdAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'forecast_runs',
        index: 'forecast_runs_userId_idx_a489d58a',
        columns: ['userId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'forecast_scenarios',
        index: 'forecast_scenarios_userId_idx_a489d58a',
        columns: ['userId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'forecast_category_values',
        foreignKey: {
          name: 'forecast_category_values_runId_fkey',
          columns: ['runId'],
          references: { schema: 'public', table: 'forecast_runs', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'forecast_model_evaluations',
        foreignKey: {
          name: 'forecast_model_evaluations_runId_fkey',
          columns: ['runId'],
          references: { schema: 'public', table: 'forecast_runs', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'forecast_monthly_values',
        foreignKey: {
          name: 'forecast_monthly_values_runId_fkey',
          columns: ['runId'],
          references: { schema: 'public', table: 'forecast_runs', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'forecast_runs',
        foreignKey: {
          name: 'forecast_runs_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'forecast_scenarios',
        foreignKey: {
          name: 'forecast_scenarios_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
