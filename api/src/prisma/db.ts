import 'dotenv/config';
import postgres from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';
import type { Contract } from './contract.d';
import contractJson from './contract.json';

// Optional cap on pooled connections (unset: the driver default of 10).
// End-to-end tests use 1 for their single-connection in-memory database.
const poolMax = Number(process.env['DATABASE_POOL_MAX']);

export const db = postgres<Contract>({
  contract: contractFromJson<Contract>(contractJson),
  url: process.env['DATABASE_URL'],
  ...(Number.isInteger(poolMax) && poolMax > 0 && { poolOptions: { max: poolMax } }),
});
