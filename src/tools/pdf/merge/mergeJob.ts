import { formatBytes } from '../../shared/files';
import { WorkerCancelledError, runWorkerJob } from '../../shared/workerRunner';
import { MERGE_LIMITS } from './limits';

export interface MergeResult {
  bytes: ArrayBuffer;
  pageCount: number;
}

export async function mergeSelectedPdfs(files: File[], signal?: AbortSignal): Promise<MergeResult> {
  if (files.length < 2) throw new Error('Choose at least two PDF files to merge.');
  if (files.length > MERGE_LIMITS.maxFiles) {
    throw new Error(`You can merge up to ${MERGE_LIMITS.maxFiles} PDFs at once.`);
  }

  let total = 0;
  const buffers: ArrayBuffer[] = [];
  for (let i = 0; i < files.length; i++) {
    const file = files[i]!;
    if (file.size === 0) throw new Error(`File ${i + 1} is empty.`);
    if (file.size > MERGE_LIMITS.maxFileBytes) {
      throw new Error(
        `File ${i + 1} is too large. The limit is ${formatBytes(MERGE_LIMITS.maxFileBytes)}.`
      );
    }
    total += file.size;
    if (total > MERGE_LIMITS.maxTotalBytes) {
      throw new Error(
        `The selected PDFs total ${formatBytes(total)}. The limit is ${formatBytes(MERGE_LIMITS.maxTotalBytes)}.`
      );
    }
    try {
      buffers.push(await file.arrayBuffer());
    } catch {
      throw new Error(`File ${i + 1} could not be read. Try choosing it again.`);
    }
    if (signal?.aborted) throw new WorkerCancelledError();
  }

  return runWorkerJob<MergeResult>({
    createWorker: () =>
      new Worker(new URL('./mergePdf.worker.ts', import.meta.url), { type: 'module' }),
    message: { files: buffers },
    transfer: buffers,
    timeoutMs: MERGE_LIMITS.timeoutMs,
    signal,
  });
}
