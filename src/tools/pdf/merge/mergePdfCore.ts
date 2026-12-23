import { PDFDocument } from 'pdf-lib';
import { formatBytes } from '../../shared/files';
import { loadPdf, verifyPdfOutput } from '../../shared/pdf';
import { MERGE_LIMITS } from './limits';

export interface MergeOutput {
  bytes: Uint8Array;
  pageCount: number;
}

export async function mergePdfBytes(inputs: readonly Uint8Array[]): Promise<MergeOutput> {
  if (inputs.length < 2) throw new Error('Choose at least two PDF files to merge.');
  if (inputs.length > MERGE_LIMITS.maxFiles) {
    throw new Error(`You can merge up to ${MERGE_LIMITS.maxFiles} PDFs at once.`);
  }
  let total = 0;
  for (let i = 0; i < inputs.length; i++) {
    const bytes = inputs[i]!;
    if (bytes.byteLength === 0) throw new Error(`File ${i + 1} is empty.`);
    if (bytes.byteLength > MERGE_LIMITS.maxFileBytes) {
      throw new Error(
        `File ${i + 1} is too large. The limit is ${formatBytes(MERGE_LIMITS.maxFileBytes)}.`
      );
    }
    total += bytes.byteLength;
  }
  if (total > MERGE_LIMITS.maxTotalBytes) {
    throw new Error(
      `The selected PDFs total ${formatBytes(total)}. The limit is ${formatBytes(MERGE_LIMITS.maxTotalBytes)}.`
    );
  }

  const merged = await PDFDocument.create();
  let pageCount = 0;
  for (let i = 0; i < inputs.length; i++) {
    const source = await loadPdf(inputs[i]!, `File ${i + 1}`, MERGE_LIMITS.maxPages);
    pageCount += source.getPageCount();
    if (pageCount > MERGE_LIMITS.maxPages) {
      throw new Error(`The merged PDF would have more than ${MERGE_LIMITS.maxPages} pages.`);
    }
    const pages = await merged.copyPages(source, source.getPageIndices());
    for (const page of pages) merged.addPage(page);
  }

  const bytes = await merged.save({ useObjectStreams: true });
  await verifyPdfOutput(bytes, pageCount);
  return { bytes, pageCount };
}
