export const IMPORT_STATUSES = [
  'PENDING',
  'PROCESSING',
  'COMPLETED',
  'FAILED',
] as const;

export type ImportStatus = (typeof IMPORT_STATUSES)[number];
