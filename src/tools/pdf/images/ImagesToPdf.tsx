import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { Download, Images, LoaderCircle } from 'lucide-react';
import { FileOrderList, type OrderedFileItem } from '../../shared/FileOrderList';
import { detectImageKind } from '../../shared/fileBytes';
import { downloadBlob, formatBytes, sanitizeBaseName } from '../../shared/files';
import { fileInput, primaryButton, secondaryButton } from '../../shared/ui';
import { WorkerCancelledError } from '../../shared/workerRunner';
import { IMAGES_TO_PDF_LIMITS } from './limits';
import { imagesSelectedToPdf } from './imagesJob';

interface SelectedImage {
  id: string;
  file: File;
}

interface ImagesResultState {
  bytes: ArrayBuffer;
  pageCount: number;
  name: string;
}

let imageSeq = 0;
const nextImageId = () => `image-${++imageSeq}`;

export default function ImagesToPdf() {
  const [items, setItems] = useState<SelectedImage[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState('');
  const [result, setResult] = useState<ImagesResultState | null>(null);
  const controllerRef = useRef<AbortController | null>(null);

  useEffect(() => () => controllerRef.current?.abort(), []);

  function clearResult() {
    setResult(null);
    setStatus('');
  }

  function handlePick(event: ChangeEvent<HTMLInputElement>) {
    const picked = Array.from(event.target.files ?? []);
    event.target.value = '';
    if (picked.length === 0) return;
    setError(null);
    clearResult();
    const next = [...items];
    let failure: string | null = null;
    for (const file of picked) {
      const label = `Image ${next.length + 1}`;
      if (next.length >= IMAGES_TO_PDF_LIMITS.maxFiles) {
        failure = `You can add up to ${IMAGES_TO_PDF_LIMITS.maxFiles} images at once.`;
        break;
      }
      if (!detectImageKind(file)) {
        failure = `${label} is not a JPG or PNG image.`;
        break;
      }
      if (file.size === 0) {
        failure = `${label} is empty.`;
        break;
      }
      if (file.size > IMAGES_TO_PDF_LIMITS.maxFileBytes) {
        failure = `${label} is too large. The limit is ${formatBytes(IMAGES_TO_PDF_LIMITS.maxFileBytes)}.`;
        break;
      }
      const total = next.reduce((sum, item) => sum + item.file.size, 0) + file.size;
      if (total > IMAGES_TO_PDF_LIMITS.maxTotalBytes) {
        failure = `The selected images total ${formatBytes(total)}. The limit is ${formatBytes(IMAGES_TO_PDF_LIMITS.maxTotalBytes)}.`;
        break;
      }
      next.push({ id: nextImageId(), file });
    }
    setItems(next);
    if (failure) setError(failure);
  }

  function moveItem(id: string, direction: -1 | 1) {
    clearResult();
    setItems(prev => {
      const index = prev.findIndex(item => item.id === id);
      const target = index + direction;
      if (index < 0 || target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      const a = prev[index]!;
      const b = prev[target]!;
      next[index] = b;
      next[target] = a;
      return next;
    });
  }

  function removeItem(id: string) {
    clearResult();
    setError(null);
    setItems(prev => prev.filter(item => item.id !== id));
  }

  async function handleCreate() {
    if (busy || items.length === 0) return;
    setError(null);
    clearResult();
    setBusy(true);
    const controller = new AbortController();
    controllerRef.current = controller;
    try {
      const created = await imagesSelectedToPdf(
        items.map(item => item.file),
        controller.signal
      );
      if (controller.signal.aborted) return;
      setResult({
        bytes: created.bytes,
        pageCount: created.pageCount,
        name: `${sanitizeBaseName(items[0]?.file.name ?? '')}-images.pdf`,
      });
      setStatus(`Created ${created.pageCount} ${created.pageCount === 1 ? 'page' : 'pages'}. Ready to download.`);
    } catch (err) {
      if (err instanceof WorkerCancelledError) {
        setStatus('Cancelled. Your images are still selected.');
        return;
      }
      setError(err instanceof Error ? err.message : 'The images could not be converted.');
    } finally {
      if (controllerRef.current === controller) controllerRef.current = null;
      setBusy(false);
    }
  }

  function handleDownload() {
    if (!result) return;
    downloadBlob(new Blob([result.bytes], { type: 'application/pdf' }), result.name);
  }

  const ordered: OrderedFileItem[] = items.map(item => ({
    id: item.id,
    name: item.file.name,
    detail: `${formatBytes(item.file.size)} · ${detectImageKind(item.file) === 'png' ? 'PNG' : 'JPEG'}`,
  }));

  return (
    <section aria-label="Images to PDF">
      <div>
        <label htmlFor="images-to-pdf-files" className="block text-xs font-medium text-fg">
          JPG and PNG images
        </label>
        <input
          id="images-to-pdf-files"
          type="file"
          multiple
          accept=".jpg,.jpeg,.png,image/jpeg,image/png"
          disabled={busy}
          onChange={handlePick}
          className={`mt-1.5 ${fileInput}`}
        />
      </div>

      <FileOrderList
        items={ordered}
        label="Images to add, in page order"
        disabled={busy}
        onMove={moveItem}
        onRemove={removeItem}
      />

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleCreate}
          disabled={busy || items.length === 0}
          className={result ? secondaryButton : primaryButton}
        >
          {busy ? (
            <LoaderCircle className="h-4 w-4 animate-spin" strokeWidth={1.75} aria-hidden />
          ) : (
            <Images className="h-4 w-4" strokeWidth={1.75} aria-hidden />
          )}
          {busy ? 'Creating PDF…' : 'Create PDF'}
        </button>
        {busy && (
          <button
            type="button"
            onClick={() => controllerRef.current?.abort()}
            className={secondaryButton}
          >
            Cancel
          </button>
        )}
        {!busy && items.length > 0 && (
          <button
            type="button"
            onClick={() => {
              clearResult();
              setError(null);
              setItems([]);
            }}
            className={secondaryButton}
          >
            Clear images
          </button>
        )}
        <p role="status" aria-live="polite" className="text-xs text-muted">
          {status}
        </p>
      </div>

      {error && (
        <p role="alert" className="mt-3 text-[13px] text-danger">
          {error}
        </p>
      )}

      {result && (
        <div className="mt-5 rounded-md border border-border bg-surface p-4">
          <h2 className="text-[15px] font-semibold">Result</h2>
          <p className="mt-1 text-xs text-muted">
            {result.pageCount} {result.pageCount === 1 ? 'page' : 'pages'} ·{' '}
            {formatBytes(result.bytes.byteLength)} · {result.name}
          </p>
          <button type="button" onClick={handleDownload} className={`mt-3 ${primaryButton}`}>
            <Download className="h-4 w-4" strokeWidth={1.75} aria-hidden />
            Download PDF
          </button>
        </div>
      )}
    </section>
  );
}
