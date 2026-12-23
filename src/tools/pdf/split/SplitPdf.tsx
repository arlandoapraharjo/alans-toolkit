import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { Download, LoaderCircle, Scissors, X } from 'lucide-react';
import { validatePdfPick } from '../../shared/fileBytes';
import { downloadBlob, formatBytes, sanitizeBaseName } from '../../shared/files';
import { fieldLabel, fileInput, primaryButton, secondaryButton, textInput } from '../../shared/ui';
import { WorkerCancelledError } from '../../shared/workerRunner';
import { SPLIT_LIMITS } from './limits';
import { splitSelectedPdf } from './splitJob';

interface SplitResultState {
  bytes: ArrayBuffer;
  pageCount: number;
  name: string;
}

export default function SplitPdf() {
  const [file, setFile] = useState<File | null>(null);
  const [selection, setSelection] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState('');
  const [result, setResult] = useState<SplitResultState | null>(null);
  const controllerRef = useRef<AbortController | null>(null);

  useEffect(() => () => controllerRef.current?.abort(), []);

  async function handlePick(event: ChangeEvent<HTMLInputElement>) {
    const picked = event.target.files?.[0];
    event.target.value = '';
    if (!picked) return;
    setError(null);
    setResult(null);
    setStatus('');
    try {
      await validatePdfPick(picked, SPLIT_LIMITS.maxFileBytes, 'This file');
      setFile(picked);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'This file could not be added.');
    }
  }

  function handleRemoveFile() {
    setFile(null);
    setResult(null);
    setError(null);
    setStatus('');
  }

  async function handleExtract() {
    if (busy || !file) return;
    if (!selection.trim()) {
      setError('Enter at least one page or range.');
      return;
    }
    setError(null);
    setResult(null);
    setStatus('');
    setBusy(true);
    const controller = new AbortController();
    controllerRef.current = controller;
    try {
      const extracted = await splitSelectedPdf(file, selection, controller.signal);
      if (controller.signal.aborted) return;
      setResult({
        bytes: extracted.bytes,
        pageCount: extracted.pageCount,
        name: `${sanitizeBaseName(file.name)}-pages.pdf`,
      });
      setStatus(`Kept ${extracted.pageCount} ${extracted.pageCount === 1 ? 'page' : 'pages'}. Ready to download.`);
    } catch (err) {
      if (err instanceof WorkerCancelledError) {
        setStatus('Split cancelled. Your file is still selected.');
        return;
      }
      setError(err instanceof Error ? err.message : 'The PDF could not be split.');
    } finally {
      if (controllerRef.current === controller) controllerRef.current = null;
      setBusy(false);
    }
  }

  function handleDownload() {
    if (!result) return;
    downloadBlob(new Blob([result.bytes], { type: 'application/pdf' }), result.name);
  }

  return (
    <section aria-label="Split PDF">
      <div>
        <label htmlFor="split-file" className={fieldLabel}>
          PDF file
        </label>
        <input
          id="split-file"
          type="file"
          accept=".pdf,application/pdf"
          disabled={busy}
          onChange={handlePick}
          className={`mt-1.5 ${fileInput}`}
        />
      </div>

      {file && (
        <div className="mt-3 flex items-center gap-2 rounded-md border border-border bg-surface px-3 py-2">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm text-fg">{file.name}</p>
            <p className="text-[11px] text-muted">{formatBytes(file.size)}</p>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={handleRemoveFile}
            aria-label="Remove selected PDF"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-hover hover:text-fg disabled:cursor-not-allowed disabled:opacity-40 sm:h-8 sm:w-8"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>
      )}

      <div className="mt-4">
        <label htmlFor="split-pages" className={fieldLabel}>
          Pages to keep
        </label>
        <input
          id="split-pages"
          type="text"
          value={selection}
          onChange={event => {
            setSelection(event.target.value);
            setResult(null);
            setStatus('');
          }}
          placeholder="1-3, 5, 8-10"
          autoComplete="off"
          spellCheck={false}
          maxLength={SPLIT_LIMITS.maxSelectionChars}
          disabled={busy}
          className={`${textInput} font-mono`}
          aria-describedby="split-pages-hint"
        />
        <p id="split-pages-hint" className="mt-1.5 text-xs text-muted">
          Use commas and ranges. Leave the end open (8-) to keep through the last page.
        </p>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleExtract}
          disabled={busy || !file || !selection.trim()}
          className={result ? secondaryButton : primaryButton}
        >
          {busy ? (
            <LoaderCircle className="h-4 w-4 animate-spin" strokeWidth={1.75} aria-hidden />
          ) : (
            <Scissors className="h-4 w-4" strokeWidth={1.75} aria-hidden />
          )}
          {busy ? 'Splitting…' : 'Keep selected pages'}
        </button>
        {busy && (
          <button type="button" onClick={() => controllerRef.current?.abort()} className={secondaryButton}>
            Cancel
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
