import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { Download, LoaderCircle, Merge } from 'lucide-react';
import { FileOrderList, type OrderedFileItem } from '../../shared/FileOrderList';
import { validatePdfPick } from '../../shared/fileBytes';
import { downloadBlob, formatBytes, sanitizeBaseName } from '../../shared/files';
import { fileInput, primaryButton, secondaryButton } from '../../shared/ui';
import { WorkerCancelledError } from '../../shared/workerRunner';
import { MERGE_LIMITS } from './limits';
import { mergeSelectedPdfs } from './mergeJob';

interface SelectedFile {
  id: string;
  file: File;
}

interface MergeResultState {
  bytes: ArrayBuffer;
  pageCount: number;
  name: string;
}

let fileSeq = 0;
const nextFileId = () => `file-${++fileSeq}`;

export default function MergePdf() {
  const [items, setItems] = useState<SelectedFile[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState('');
  const [result, setResult] = useState<MergeResultState | null>(null);
  const controllerRef = useRef<AbortController | null>(null);

  useEffect(() => () => controllerRef.current?.abort(), []);

  function clearResult() {
    setResult(null);
    setStatus('');
  }

  async function handlePick(event: ChangeEvent<HTMLInputElement>) {
    const picked = Array.from(event.target.files ?? []);
    event.target.value = '';
    if (picked.length === 0) return;
    setError(null);
    clearResult();
    const next = [...items];
    let failure: string | null = null;
    for (const file of picked) {
      const label = `File ${next.length + 1}`;
      if (next.length >= MERGE_LIMITS.maxFiles) {
        failure = `You can merge up to ${MERGE_LIMITS.maxFiles} PDFs at once.`;
        break;
      }
      const total = next.reduce((sum, item) => sum + item.file.size, 0) + file.size;
      if (total > MERGE_LIMITS.maxTotalBytes) {
        failure = `The selected PDFs total ${formatBytes(total)}. The limit is ${formatBytes(MERGE_LIMITS.maxTotalBytes)}.`;
        break;
      }
      try {
        await validatePdfPick(file, MERGE_LIMITS.maxFileBytes, label);
        next.push({ id: nextFileId(), file });
      } catch (err) {
        failure = err instanceof Error ? err.message : `${label} could not be added.`;
        break;
      }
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

  async function handleMerge() {
    if (busy) return;
    if (items.length < 2) {
      setError('Choose at least two PDF files to merge.');
      return;
    }
    setError(null);
    clearResult();
    setBusy(true);
    const controller = new AbortController();
    controllerRef.current = controller;
    try {
      const merged = await mergeSelectedPdfs(
        items.map(item => item.file),
        controller.signal
      );
      if (controller.signal.aborted) return;
      setResult({
        bytes: merged.bytes,
        pageCount: merged.pageCount,
        name: `${sanitizeBaseName(items[0]?.file.name ?? '')}-merged.pdf`,
      });
      setStatus(`Merged ${merged.pageCount} pages. Ready to download.`);
    } catch (err) {
      if (err instanceof WorkerCancelledError) {
        setStatus('Merge cancelled. Your files are still selected.');
        return;
      }
      setError(err instanceof Error ? err.message : 'The PDFs could not be merged.');
      setStatus('');
    } finally {
      if (controllerRef.current === controller) controllerRef.current = null;
      setBusy(false);
    }
  }

  function handleCancel() {
    controllerRef.current?.abort();
  }

  function handleDownload() {
    if (!result) return;
    downloadBlob(new Blob([result.bytes], { type: 'application/pdf' }), result.name);
  }

  const ordered: OrderedFileItem[] = items.map(item => ({
    id: item.id,
    name: item.file.name,
    detail: formatBytes(item.file.size),
  }));

  return (
    <section aria-label="Merge PDF">
      <div>
        <label htmlFor="merge-files" className="block text-xs font-medium text-fg">
          PDF files
        </label>
        <input
          id="merge-files"
          type="file"
          multiple
          accept=".pdf,application/pdf"
          disabled={busy}
          onChange={handlePick}
          className={`mt-1.5 ${fileInput}`}
        />
      </div>

      <FileOrderList
        items={ordered}
        label="PDFs to merge, in output order"
        disabled={busy}
        onMove={moveItem}
        onRemove={removeItem}
      />

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleMerge}
          disabled={busy || items.length === 0}
          className={result ? secondaryButton : primaryButton}
        >
          {busy ? (
            <LoaderCircle className="h-4 w-4 animate-spin" strokeWidth={1.75} aria-hidden />
          ) : (
            <Merge className="h-4 w-4" strokeWidth={1.75} aria-hidden />
          )}
          {busy ? 'Merging…' : 'Merge PDFs'}
        </button>
        {busy && (
          <button type="button" onClick={handleCancel} className={secondaryButton}>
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
            Clear files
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
