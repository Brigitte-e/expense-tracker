import { createHash } from 'node:crypto';

/**
 * Part of the hash of transactions added by hand. It's the id of the account
 * that held them when transactions had one, so it can't change.
 */
export function manualAccountId(userId: string): string {
  const hash = createHash('sha256').update(`manual\n${userId}`).digest('hex');
  // Shaped as a UUID v8, the version for custom ids.
  return [
    hash.slice(0, 8),
    hash.slice(8, 12),
    `8${hash.slice(13, 16)}`,
    `8${hash.slice(17, 20)}`,
    hash.slice(20, 32),
  ].join('-');
}
