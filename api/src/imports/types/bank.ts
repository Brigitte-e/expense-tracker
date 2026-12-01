export const BANKS = ['REVOLUT', 'MONOBANK', 'PRIVAT'] as const;

export type Bank = (typeof BANKS)[number];
