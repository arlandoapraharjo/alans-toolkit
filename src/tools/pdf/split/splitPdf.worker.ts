import { extractPdfPages } from './splitPdfCore';

interface SplitRequest {
  file: ArrayBuffer;
  selection: string;
}

interface WorkerScope {
  onmessage: ((event: MessageEvent<SplitRequest>) => void) | null;
  postMessage: (message: unknown, transfer?: Transferable[]) => void;
}

const scope = self as unknown as WorkerScope;

scope.onmessage = async event => {
  try {
    const result = await extractPdfPages(new Uint8Array(event.data.file), event.data.selection);
    const buffer = result.bytes.buffer as ArrayBuffer;
    scope.postMessage(
      { ok: true, result: { bytes: buffer, pageCount: result.pageCount } },
      [buffer]
    );
  } catch (error) {
    scope.postMessage({ ok: false, message: error instanceof Error ? error.message : '' });
  }
};
