import { describe, expect, it, vi } from 'vitest';
import {
  WorkerCancelledError,
  WorkerTimeoutError,
  runWorkerJob,
} from './workerRunner';

class FakeWorker {
  static instances: FakeWorker[] = [];
  onmessage: ((event: { data: unknown }) => void) | null = null;
  onerror: (() => void) | null = null;
  onmessageerror: (() => void) | null = null;
  postMessage = vi.fn();
  terminate = vi.fn();

  constructor() {
    FakeWorker.instances.push(this);
  }
}

function withFakeWorker() {
  FakeWorker.instances = [];
  vi.stubGlobal('Worker', FakeWorker);
  return () => new FakeWorker() as unknown as Worker;
}

describe('runWorkerJob', () => {
  it('resolves with the worker result and terminates the worker', async () => {
    const createWorker = withFakeWorker();
    const job = runWorkerJob<{ value: number }>({
      createWorker,
      message: { input: 1 },
      timeoutMs: 1000,
    });
    const worker = FakeWorker.instances[0]!;
    expect(worker.postMessage).toHaveBeenCalledWith({ input: 1 }, []);
    worker.onmessage?.({ data: { ok: true, result: { value: 42 } } });
    await expect(job).resolves.toEqual({ value: 42 });
    expect(worker.terminate).toHaveBeenCalledOnce();
  });

  it('maps worker errors and falls back to generic messages', async () => {
    const createWorker = withFakeWorker();
    const mapped = runWorkerJob({
      createWorker,
      message: {},
      timeoutMs: 1000,
      mapError: raw => (raw === 'encrypted' ? 'Password-protected.' : ''),
    });
    FakeWorker.instances[0]!.onmessage?.({ data: { ok: false, message: 'encrypted' } });
    await expect(mapped).rejects.toThrow('Password-protected.');

    const fallback = runWorkerJob({ createWorker, message: {}, timeoutMs: 1000 });
    FakeWorker.instances[1]!.onmessage?.({ data: { ok: false } });
    await expect(fallback).rejects.toThrow('The file could not be processed.');

    const crashed = runWorkerJob({ createWorker, message: {}, timeoutMs: 1000 });
    FakeWorker.instances[2]!.onerror?.();
    await expect(crashed).rejects.toThrow('The file may be damaged, encrypted, or too large.');
  });

  it('rejects before starting when already aborted', async () => {
    const createWorker = vi.fn();
    const controller = new AbortController();
    controller.abort();
    await expect(
      runWorkerJob({ createWorker, message: {}, timeoutMs: 1000, signal: controller.signal })
    ).rejects.toBeInstanceOf(WorkerCancelledError);
    expect(createWorker).not.toHaveBeenCalled();
  });

  it('aborts an in-flight job and terminates the worker', async () => {
    const createWorker = withFakeWorker();
    const controller = new AbortController();
    const job = runWorkerJob({
      createWorker,
      message: {},
      timeoutMs: 1000,
      signal: controller.signal,
    });
    controller.abort();
    await expect(job).rejects.toBeInstanceOf(WorkerCancelledError);
    expect(FakeWorker.instances[0]!.terminate).toHaveBeenCalledOnce();
  });

  it('times out a stuck job and terminates the worker', async () => {
    vi.useFakeTimers();
    const createWorker = withFakeWorker();
    const job = runWorkerJob({ createWorker, message: {}, timeoutMs: 250 });
    const assertion = expect(job).rejects.toBeInstanceOf(WorkerTimeoutError);
    await vi.advanceTimersByTimeAsync(250);
    await assertion;
    expect(FakeWorker.instances[0]!.terminate).toHaveBeenCalledOnce();
    vi.useRealTimers();
  });

  it('fails clearly when the browser cannot start a worker', async () => {
    await expect(
      runWorkerJob({
        createWorker: () => {
          throw new Error('blocked');
        },
        message: {},
        timeoutMs: 1000,
      })
    ).rejects.toThrow('could not start a background worker');
  });
});
