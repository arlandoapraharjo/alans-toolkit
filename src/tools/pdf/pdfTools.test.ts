import { describe, expect, it } from 'vitest';
import { PDFDocument } from 'pdf-lib';
import { hasPdfMagic } from '../shared/fileBytes';
import { loadPdf } from '../shared/pdf';
import { mergePdfBytes } from './merge/mergePdfCore';
import { MERGE_LIMITS } from './merge/limits';
import { extractPdfPages, parsePageSelection } from './split/splitPdfCore';
import { imagesToPdfBytes } from './images/imagesToPdfCore';
import { IMAGES_TO_PDF_LIMITS } from './images/limits';

const PNG_1X1 = Uint8Array.from(
  atob(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='
  ),
  c => c.charCodeAt(0)
);

async function makePdf(sizes: [number, number][]): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  for (const [width, height] of sizes) doc.addPage([width, height]);
  return doc.save();
}

describe('mergePdfBytes', () => {
  it('merges PDFs in order and returns a verified page count', async () => {
    const a = await makePdf([
      [100, 100],
      [110, 110],
    ]);
    const b = await makePdf([[200, 200]]);
    const result = await mergePdfBytes([a, b]);
    expect(result.pageCount).toBe(3);
    expect(hasPdfMagic(result.bytes)).toBe(true);

    const merged = await PDFDocument.load(result.bytes);
    expect(merged.getPageCount()).toBe(3);
    expect(merged.getPage(0).getWidth()).toBe(100);
    expect(merged.getPage(2).getWidth()).toBe(200);
  });

  it('rejects too few, too many, empty, oversized, and non-PDF inputs', async () => {
    const a = await makePdf([[100, 100]]);
    await expect(mergePdfBytes([a])).rejects.toThrow('at least two');
    await expect(
      mergePdfBytes(Array.from({ length: MERGE_LIMITS.maxFiles + 1 }, () => a))
    ).rejects.toThrow(`up to ${MERGE_LIMITS.maxFiles}`);
    await expect(mergePdfBytes([a, new Uint8Array()])).rejects.toThrow('File 2 is empty.');
    await expect(
      mergePdfBytes([a, new Uint8Array(MERGE_LIMITS.maxFileBytes + 1)])
    ).rejects.toThrow('File 2 is too large');
    await expect(mergePdfBytes([a, new TextEncoder().encode('not a pdf')])).rejects.toThrow(
      'File 2 is not a readable PDF'
    );
    const fake = new TextEncoder().encode('%PDF-1.7\ngarbage');
    await expect(mergePdfBytes([a, fake])).rejects.toThrow('File 2 could not be read as a PDF');
  });

  it('rejects merged output over the page limit', async () => {
    const a = await makePdf([[100, 100]]);
    const b = await makePdf([[100, 100]]);
    await expect(loadPdf(a, 'File 1', 0)).rejects.toThrow('File 1 has 1 pages. The limit is 0.');
    await expect(mergePdfBytes([a, b])).resolves.toMatchObject({ pageCount: 2 });
  });

  it('rejects corrupt PDFs that only look like PDFs', async () => {
    const a = await makePdf([[100, 100]]);
    await expect(
      mergePdfBytes([a, new TextEncoder().encode('%PDF-1.7\n%%EOF')])
    ).rejects.toThrow('could not be read as a PDF');
  });
});

describe('parsePageSelection', () => {
  it('expands pages, ranges, and open-ended ranges in order', () => {
    expect(parsePageSelection('1-3, 5, 8-', 10)).toEqual([0, 1, 2, 4, 7, 8, 9]);
    expect(parsePageSelection(' 2 , 2-3 ', 5)).toEqual([1, 1, 2]);
    expect(parsePageSelection('1', 1)).toEqual([0]);
  });

  it('rejects malformed, reversed, out-of-range, and oversized selections', () => {
    expect(() => parsePageSelection('   ', 3)).toThrow('at least one page');
    expect(() => parsePageSelection('1-', 0)).toThrow('start at 1');
    expect(() => parsePageSelection('abc', 3)).toThrow('Use page numbers');
    expect(() => parsePageSelection('0', 3)).toThrow('start at 1');
    expect(() => parsePageSelection('3-1', 3)).toThrow('reversed');
    expect(() => parsePageSelection('1-4', 3)).toThrow('Page 4 does not exist. This PDF has 3 pages.');
    expect(() => parsePageSelection('1-3', 2)).toThrow('Page 3 does not exist');
    expect(() => parsePageSelection('1-999', 1000)).toThrow('up to 500 pages');
    expect(() => parsePageSelection('1,'.repeat(300), 3)).toThrow('too long');
  });
});

describe('extractPdfPages', () => {
  it('copies selected pages in the requested order', async () => {
    const pdf = await makePdf([
      [100, 100],
      [200, 200],
      [300, 300],
    ]);
    const result = await extractPdfPages(pdf, '3, 1');
    expect(result.pageCount).toBe(2);
    const out = await PDFDocument.load(result.bytes);
    expect(out.getPageCount()).toBe(2);
    expect(out.getPage(0).getWidth()).toBe(300);
    expect(out.getPage(1).getWidth()).toBe(100);
  });

  it('rejects empty, oversized, corrupt, and out-of-range input', async () => {
    await expect(extractPdfPages(new Uint8Array(), '1')).rejects.toThrow('This PDF is empty.');
    await expect(
      extractPdfPages(new Uint8Array(25 * 1024 * 1024 + 1), '1')
    ).rejects.toThrow('too large');
    await expect(
      extractPdfPages(new TextEncoder().encode('%PDF-1.7\nbroken'), '1')
    ).rejects.toThrow('could not be read as a PDF');
    const pdf = await makePdf([[100, 100]]);
    await expect(extractPdfPages(pdf, '2')).rejects.toThrow('Page 2 does not exist');
  });
});

describe('imagesToPdfBytes', () => {
  it('places each image on its own A4 page and validates the result', async () => {
    const result = await imagesToPdfBytes([
      { bytes: PNG_1X1, kind: 'png' },
      { bytes: PNG_1X1, kind: 'png' },
    ]);
    expect(result.pageCount).toBe(2);
    const out = await PDFDocument.load(result.bytes);
    expect(out.getPageCount()).toBe(2);
    expect(out.getPage(0).getWidth()).toBeCloseTo(595.28, 1);
    expect(out.getPage(0).getHeight()).toBeCloseTo(841.89, 1);
  });

  it('rejects empty, too many, wrong-format, and corrupt images', async () => {
    await expect(imagesToPdfBytes([])).rejects.toThrow('at least one');
    await expect(
      imagesToPdfBytes(
        Array.from({ length: IMAGES_TO_PDF_LIMITS.maxFiles + 1 }, () => ({
          bytes: PNG_1X1,
          kind: 'png' as const,
        }))
      )
    ).rejects.toThrow(`up to ${IMAGES_TO_PDF_LIMITS.maxFiles}`);
    await expect(imagesToPdfBytes([{ bytes: new Uint8Array(), kind: 'png' }])).rejects.toThrow(
      'Image 1 is empty.'
    );
    await expect(
      imagesToPdfBytes([{ bytes: new TextEncoder().encode('nope'), kind: 'png' }])
    ).rejects.toThrow('Image 1 could not be read as a PNG image.');
    const badPng = new Uint8Array(32);
    badPng.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    await expect(imagesToPdfBytes([{ bytes: badPng, kind: 'png' }])).rejects.toThrow(
      'Image 1 could not be read as a PNG image.'
    );
  });

  it('rejects images over the dimension limit', async () => {
    const hugePng = new Uint8Array(33);
    hugePng.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const view = new DataView(hugePng.buffer);
    view.setUint32(16, 10_001, false);
    view.setUint32(20, 1, false);
    await expect(imagesToPdfBytes([{ bytes: hugePng, kind: 'png' }])).rejects.toThrow(
      '10,000 px per side'
    );
  });
});
