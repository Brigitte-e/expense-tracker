#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/382f7a4ba879525cfa7c301923cb9f6323a2de3d000de32fec61bc6a69037f64/contract';
import startContract from '../../snapshots/382f7a4ba879525cfa7c301923cb9f6323a2de3d000de32fec61bc6a69037f64/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/881a0b1c278b077c65e0b80d0ee2c76b8b11a937f663cfdcac9f973a7fcb3b27/contract';
import endContract from '../../snapshots/881a0b1c278b077c65e0b80d0ee2c76b8b11a937f663cfdcac9f973a7fcb3b27/contract.json' with { type: 'json' };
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
        table: 'forecast_settings',
        columns: [
          col('createdAt', 'timestamptz', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-string@1' },
          }),
          col('defaultHorizon', 'int4', {
            notNull: true,
            default: lit(12),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('inflationCountry', 'text', {
            notNull: true,
            default: lit('ES'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('manualInflation', 'jsonb', { codecRef: { codecId: 'pg/jsonb@1' } }),
          col('simulations', 'int4', {
            notNull: true,
            default: lit(10000),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('startingBalances', 'jsonb', { codecRef: { codecId: 'pg/jsonb@1' } }),
          col('timezone', 'text', {
            notNull: true,
            default: lit('Europe/Madrid'),
            codecRef: { codecId: 'pg/text@1' },
          }),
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
        table: 'inflation_category_mappings',
        columns: [
          col('categoryName', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('coicop', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-string@1' },
          }),
          col('excluded', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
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
        table: 'inflation_observations',
        columns: [
          col('annualRate', 'float8', { codecRef: { codecId: 'pg/float8@1' } }),
          col('coicop', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('country', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('dataset', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('indexBase', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('indexValue', 'float8', { codecRef: { codecId: 'pg/float8@1' } }),
          col('monthlyRate', 'float8', { codecRef: { codecId: 'pg/float8@1' } }),
          col('period', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('publishedAt', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('retrievedAt', 'timestamptz', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-string@1' },
          }),
          col('revision', 'int4', {
            notNull: true,
            default: lit(1),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('source', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('status', 'text', { codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'inflation_sync_state',
        columns: [
          col('country', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('lastAttemptAt', 'timestamptz', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-string@1' },
          }),
          col('lastError', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('lastSuccessAt', 'timestamptz', { codecRef: { codecId: 'pg/timestamptz-string@1' } }),
          col('latestPeriod', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('observationCount', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('publishedAt', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('source', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'transaction_classification_overrides',
        columns: [
          col('createdAt', 'timestamptz', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-string@1' },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('kind', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('transactionId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('userId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.addUnique({
        schema: 'public',
        table: 'forecast_settings',
        constraint: 'forecast_settings_userId_key',
        columns: ['userId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'inflation_category_mappings',
        constraint: 'inflation_category_mappings_userId_categoryName_key',
        columns: ['userId', 'categoryName'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'inflation_observations',
        constraint: 'inflation_observations_dataset_country_coicop_period_key',
        columns: ['dataset', 'country', 'coicop', 'period'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'inflation_sync_state',
        constraint: 'inflation_sync_state_source_country_key',
        columns: ['source', 'country'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'transaction_classification_overrides',
        constraint: 'transaction_classification_overrides_userId_transactionId_key',
        columns: ['userId', 'transactionId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'inflation_category_mappings',
        index: 'inflation_category_mappings_userId_idx_a489d58a',
        columns: ['userId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'inflation_observations',
        index: 'inflation_observations_country_coicop_idx_7f6e88a3',
        columns: ['country', 'coicop'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'transaction_classification_overrides',
        index: 'transaction_classification_overrides_transactionId_idx_d3180832',
        columns: ['transactionId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'transaction_classification_overrides',
        index: 'transaction_classification_overrides_userId_idx_a489d58a',
        columns: ['userId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'forecast_settings',
        foreignKey: {
          name: 'forecast_settings_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'inflation_category_mappings',
        foreignKey: {
          name: 'inflation_category_mappings_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'transaction_classification_overrides',
        foreignKey: {
          name: 'transaction_classification_overrides_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'transaction_classification_overrides',
        foreignKey: {
          name: 'transaction_classification_overrides_transactionId_fkey',
          columns: ['transactionId'],
          references: { schema: 'public', table: 'transactions', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
