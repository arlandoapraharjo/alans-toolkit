import { MB } from '../../shared/files';

export const SPLIT_LIMITS = {
  maxFileBytes: 25 * MB,
  maxPages: 500,
  maxSelectionChars: 500,
  timeoutMs: 30_000,
} as const;
