import { MB } from '../../shared/files';

export const MERGE_LIMITS = {
  maxFiles: 20,
  maxFileBytes: 25 * MB,
  maxTotalBytes: 60 * MB,
  maxPages: 500,
  timeoutMs: 45_000,
} as const;
