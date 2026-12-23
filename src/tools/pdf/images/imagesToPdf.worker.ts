import type { ImageKind } from '../../shared/fileBytes';
import { imagesToPdfBytes } from './imagesToPdfCore';

interface ImagesRequest {
  files: { buffer: ArrayBuffer; kind: ImageKind }[];
}

interface WorkerScope {
  onmessage: ((event: MessageEvent<ImagesRequest>) => void) | null;
  postMessage: (message: unknown, transfer?: Transferable[]) => void;
}

const scope = self as unknown as WorkerScope;

scope.onmessage = async event => {
  try {
    const result = await imagesToPdfBytes(
      event.data.files.map(file => ({ bytes: new Uint8Array(file.buffer), kind: file.kind }))
    );
    const buffer = result.bytes.buffer as ArrayBuffer;
    scope.postMessage(
      { ok: true, result: { bytes: buffer, pageCount: result.pageCount } },
      [buffer]
    );
  } catch (error) {
    scope.postMessage({ ok: false, message: error instanceof Error ? error.message : '' });
  }
};
