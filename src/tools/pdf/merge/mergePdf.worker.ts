import { mergePdfBytes } from './mergePdfCore';

interface MergeRequest {
  files: ArrayBuffer[];
}

interface WorkerScope {
  onmessage: ((event: MessageEvent<MergeRequest>) => void) | null;
  postMessage: (message: unknown, transfer?: Transferable[]) => void;
}

const scope = self as unknown as WorkerScope;

scope.onmessage = async event => {
  try {
    const result = await mergePdfBytes(event.data.files.map(buffer => new Uint8Array(buffer)));
    const buffer = result.bytes.buffer as ArrayBuffer;
    scope.postMessage(
      { ok: true, result: { bytes: buffer, pageCount: result.pageCount } },
      [buffer]
    );
  } catch (error) {
    scope.postMessage({ ok: false, message: error instanceof Error ? error.message : '' });
  }
};
