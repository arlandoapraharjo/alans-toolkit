import { detectImageKind, type ImageKind } from '../../shared/fileBytes';
import { formatBytes } from '../../shared/files';
import { WorkerCancelledError, runWorkerJob } from '../../shared/workerRunner';
import { IMAGES_TO_PDF_LIMITS } from './limits';

export interface ImagesToPdfResult {
  bytes: ArrayBuffer;
  pageCount: number;
}

export async function imagesSelectedToPdf(
  files: File[],
  signal?: AbortSignal
): Promise<ImagesToPdfResult> {
  if (files.length === 0) throw new Error('Choose at least one JPG or PNG image.');
  if (files.length > IMAGES_TO_PDF_LIMITS.maxFiles) {
    throw new Error(`You can add up to ${IMAGES_TO_PDF_LIMITS.maxFiles} images at once.`);
  }
  let total = 0;
  const payload: { buffer: ArrayBuffer; kind: ImageKind }[] = [];
  for (let i = 0; i < files.length; i++) {
    const file = files[i]!;
    const label = `Image ${i + 1}`;
    const kind = detectImageKind(file);
    if (!kind) throw new Error(`${label} is not a JPG or PNG image.`);
    if (file.size === 0) throw new Error(`${label} is empty.`);
    if (file.size > IMAGES_TO_PDF_LIMITS.maxFileBytes) {
      throw new Error(
        `${label} is too large. The limit is ${formatBytes(IMAGES_TO_PDF_LIMITS.maxFileBytes)}.`
      );
    }
    total += file.size;
    if (total > IMAGES_TO_PDF_LIMITS.maxTotalBytes) {
      throw new Error(
        `The selected images total ${formatBytes(total)}. The limit is ${formatBytes(IMAGES_TO_PDF_LIMITS.maxTotalBytes)}.`
      );
    }
    let buffer: ArrayBuffer;
    try {
      buffer = await file.arrayBuffer();
    } catch {
      throw new Error(`${label} could not be read. Try choosing it again.`);
    }
    payload.push({ buffer, kind });
    if (signal?.aborted) throw new WorkerCancelledError();
  }

  return runWorkerJob<ImagesToPdfResult>({
    createWorker: () =>
      new Worker(new URL('./imagesToPdf.worker.ts', import.meta.url), { type: 'module' }),
    message: { files: payload },
    transfer: payload.map(item => item.buffer),
    timeoutMs: IMAGES_TO_PDF_LIMITS.timeoutMs,
    signal,
  });
}
