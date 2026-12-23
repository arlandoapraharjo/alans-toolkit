import { PDFDocument } from 'pdf-lib';
import { formatBytes } from '../../shared/files';
import { loadPdf, verifyPdfOutput } from '../../shared/pdf';
import { SPLIT_LIMITS } from './limits';

export interface SplitOutput {
  bytes: Uint8Array;
  pageCount: number;
}

/** Parses "1-3, 5, 8-" into zero-based page indices, in the order written. */
export function parsePageSelection(spec: string, pageCount: number): number[] {
  const trimmed = spec.trim();
  if (!trimmed) throw new Error('Enter at least one page or range.');
  if (trimmed.length > SPLIT_LIMITS.maxSelectionChars) {
    throw new Error('That page list is too long. Keep it under 500 characters.');
  }
  const tokens = trimmed.split(/[\s,]+/).filter(Boolean);
  const pages: number[] = [];
  for (const token of tokens) {
    const match = /^(\d+)(?:-(\d*))?$/.exec(token);
    if (!match) throw new Error('Use page numbers like 1-3, 5, 8-10.');
    const start = Number(match[1]);
    if (!Number.isSafeInteger(start) || start < 1) throw new Error('Page numbers start at 1.');
    let end = start;
    if (token.includes('-')) {
      end = match[2] === '' || match[2] === undefined ? pageCount : Number(match[2]);
      if (!Number.isSafeInteger(end) || end < 1) throw new Error('Page numbers start at 1.');
      if (end < start) throw new Error(`Range ${token} is reversed. Write it from low to high.`);
    }
    if (start > pageCount || end > pageCount) {
      const missing = Math.max(start, end);
      throw new Error(
        `Page ${missing} does not exist. This PDF has ${pageCount} ${pageCount === 1 ? 'page' : 'pages'}.`
      );
    }
    for (let page = start; page <= end; page++) {
      pages.push(page - 1);
      if (pages.length > SPLIT_LIMITS.maxPages) {
        throw new Error(`You can keep up to ${SPLIT_LIMITS.maxPages} pages at once.`);
      }
    }
  }
  return pages;
}

export async function extractPdfPages(bytes: Uint8Array, selection: string): Promise<SplitOutput> {
  if (bytes.byteLength === 0) throw new Error('This PDF is empty.');
  if (bytes.byteLength > SPLIT_LIMITS.maxFileBytes) {
    throw new Error(
      `This PDF is too large (${formatBytes(bytes.byteLength)}). The limit is ${formatBytes(SPLIT_LIMITS.maxFileBytes)}.`
    );
  }
  const source = await loadPdf(bytes, 'This PDF', SPLIT_LIMITS.maxPages);
  const indices = parsePageSelection(selection, source.getPageCount());
  const out = await PDFDocument.create();
  const copied = await out.copyPages(source, indices);
  for (const page of copied) out.addPage(page);
  const result = await out.save({ useObjectStreams: true });
  await verifyPdfOutput(result, indices.length);
  return { bytes: result, pageCount: indices.length };
}
