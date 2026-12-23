export class WorkerCancelledError extends Error {
  constructor() {
    super('Processing cancelled.');
    this.name = 'WorkerCancelledError';
  }
}

export class WorkerTimeoutError extends Error {
  constructor() {
    super('Processing took too long and was stopped. Try smaller files.');
    this.name = 'WorkerTimeoutError';
  }
}

export interface WorkerJobOptions {
  createWorker: () => Worker;
  message: unknown;
  transfer?: Transferable[];
  timeoutMs: number;
  signal?: AbortSignal;
  mapError?: (message: string) => string;
}

/** Runs one worker job with timeout, cancellation, and guaranteed termination. */
export function runWorkerJob<Result>(options: WorkerJobOptions): Promise<Result> {
  return new Promise((resolve, reject) => {
    if (options.signal?.aborted) {
      reject(new WorkerCancelledError());
      return;
    }
    let worker: Worker;
    try {
      worker = options.createWorker();
    } catch {
      reject(
        new Error('This browser could not start a background worker. Try a current browser.')
      );
      return;
    }

    let settled = false;
    const finish = (callback: () => void) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      options.signal?.removeEventListener('abort', onAbort);
      worker.onmessage = null;
      worker.onerror = null;
      worker.onmessageerror = null;
      worker.terminate();
      callback();
    };
    const onAbort = () => finish(() => reject(new WorkerCancelledError()));
    const timer = window.setTimeout(
      () => finish(() => reject(new WorkerTimeoutError())),
      options.timeoutMs
    );
    options.signal?.addEventListener('abort', onAbort, { once: true });

    worker.onmessage = event => {
      const data = event.data as
        | { ok: true; result: Result }
        | { ok: false; message?: string }
        | null;
      if (data?.ok) {
        finish(() => resolve(data.result));
        return;
      }
      const raw = data && !data.ok ? (data.message ?? '') : '';
      const mapped = options.mapError?.(raw);
      finish(() => reject(new Error(mapped || raw || 'The file could not be processed.')));
    };
    worker.onerror = () =>
      finish(() =>
        reject(new Error('Processing failed. The file may be damaged, encrypted, or too large.'))
      );
    worker.onmessageerror = () =>
      finish(() => reject(new Error('Processing failed while reading the result.')));

    try {
      worker.postMessage(options.message, options.transfer ?? []);
    } catch {
      finish(() => reject(new Error('The selected files could not be sent for processing.')));
    }
  });
}
