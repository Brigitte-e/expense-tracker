import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { createServer } from 'node:net';
import { join } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';

export interface TestDatabase {
  url: string;
  stop(): Promise<void>;
}

async function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      server.close(() => (typeof address === 'object' && address ? resolve(address.port) : reject(new Error('No port'))));
    });
  });
}

/**
 * A throwaway in-memory Postgres (PGlite) served over the Postgres wire
 * protocol, with the repository's real migrations applied. Nothing touches
 * the database in .env, and no migration ref file is written.
 */
export async function startTestDatabase(): Promise<TestDatabase> {
  const db = await PGlite.create();
  const port = await freePort();
  const server = new PGLiteSocketServer({ db, port, host: '127.0.0.1' });
  await server.start();
  const url = `postgresql://postgres:postgres@127.0.0.1:${port}/postgres?sslmode=disable`;
  // Asynchronous on purpose: the database server runs on this process's
  // event loop, so a blocking child process would deadlock it.
  await promisify(execFile)('npx', ['prisma', 'db', 'migrate', '--db', url, '--no-advance-ref', '--yes'], {
    cwd: join(__dirname, '..', '..'),
    env: { ...process.env, DATABASE_URL: url },
  });
  return {
    url,
    async stop() {
      await server.stop();
      await db.close();
    },
  };
}
