import { createHash } from 'node:crypto';

export const MANUAL_ACCOUNT_NAME = 'Manual';

/**
 * The id of the account holding the transactions a user adds by hand. It's
 * derived from the user's id, so concurrent requests can't create two.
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
