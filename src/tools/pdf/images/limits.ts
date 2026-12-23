import { MB } from '../../shared/files';

export const IMAGES_TO_PDF_LIMITS = {
  maxFiles: 20,
  maxFileBytes: 15 * MB,
  maxTotalBytes: 40 * MB,
  maxPixels: 40_000_000,
  maxDimension: 10_000,
  timeoutMs: 45_000,
} as const;
