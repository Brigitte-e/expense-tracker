import { startTestDatabase, type TestDatabase } from './test-database';

declare global {
  var __TEST_DATABASE__: TestDatabase | undefined;
}

/**
 * Starts the throwaway database before any e2e file is loaded, so the ORM
 * client (which reads DATABASE_URL on import) never sees the real database.
 */
export default async function globalSetup(): Promise<void> {
  const database = await startTestDatabase();
  globalThis.__TEST_DATABASE__ = database;
  process.env.DATABASE_URL = database.url;
  // The PGlite socket server cannot open a second connection while one is busy.
  process.env.DATABASE_POOL_MAX = '1';
  process.env.INFLATION_SYNC_ENABLED = 'false';
}
