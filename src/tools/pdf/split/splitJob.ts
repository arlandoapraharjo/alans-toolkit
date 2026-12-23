import { formatBytes } from '../../shared/files';
import { isPdfCandidate } from '../../shared/fileBytes';
import { runWorkerJob } from '../../shared/workerRunner';
import { SPLIT_LIMITS } from './limits';

export interface SplitResult {
  bytes: ArrayBuffer;
  pageCount: number;
}

export async function splitSelectedPdf(
  file: File,
  selection: string,
  signal?: AbortSignal
): Promise<SplitResult> {
  if (!isPdfCandidate(file)) throw new Error('This file is not a PDF. Choose a .pdf file.');
  if (file.size === 0) throw new Error('This PDF is empty.');
  if (file.size > SPLIT_LIMITS.maxFileBytes) {
    throw new Error(
      `This PDF is too large (${formatBytes(file.size)}). The limit is ${formatBytes(SPLIT_LIMITS.maxFileBytes)}.`
    );
  }
  let buffer: ArrayBuffer;
  try {
    buffer = await file.arrayBuffer();
  } catch {
    throw new Error('This PDF could not be read. Try choosing it again.');
  }
  return runWorkerJob<SplitResult>({
    createWorker: () =>
      new Worker(new URL('./splitPdf.worker.ts', import.meta.url), { type: 'module' }),
    message: { file: buffer, selection },
    transfer: [buffer],
    timeoutMs: SPLIT_LIMITS.timeoutMs,
    signal,
  });
}
