import { describe, expect, it } from 'vitest';
import {
  detectImageKind,
  hasPdfMagic,
  imageDimensions,
  isJpegMagic,
  isPngMagic,
  readFileBytes,
  readPdfBytes,
  startsWithBytes,
  validatePdfPick,
} from './fileBytes';
import { KB } from './files';

const PDF_BYTES = new TextEncoder().encode('%PDF-1.7\nbody');
const PNG_1X1 = Uint8Array.from(
  atob(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='
  ),
  c => c.charCodeAt(0)
);

function fileOf(name: string, bytes: Uint8Array, type = ''): File {
  return new File([new Uint8Array(bytes)], name, { type });
}

describe('magic byte helpers', () => {
  it('recognizes PDF headers within the first 1024 bytes only', () => {
    expect(hasPdfMagic(PDF_BYTES)).toBe(true);
    const prefixed = new Uint8Array(1024 + PDF_BYTES.length);
    prefixed.set(PDF_BYTES, 1024);
    expect(hasPdfMagic(prefixed)).toBe(true);
    const tooLate = new Uint8Array(1030 + PDF_BYTES.length);
    tooLate.set(PDF_BYTES, 1030);
    expect(hasPdfMagic(tooLate)).toBe(false);
    expect(hasPdfMagic(new Uint8Array([1, 2, 3]))).toBe(false);
  });

  it('recognizes PNG and JPEG signatures', () => {
    expect(isPngMagic(PNG_1X1)).toBe(true);
    expect(isJpegMagic(PNG_1X1)).toBe(false);
    expect(isJpegMagic(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe(true);
    expect(startsWithBytes(new Uint8Array([1]), [1, 2])).toBe(false);
  });

  it('reads PNG dimensions and rejects truncated PNGs', () => {
    expect(imageDimensions(PNG_1X1, 'png')).toEqual({ width: 1, height: 1 });
    expect(imageDimensions(PNG_1X1.slice(0, 10), 'png')).toBeNull();
    expect(imageDimensions(new Uint8Array(24), 'png')).toBeNull();
  });

  it('reads JPEG dimensions from the start-of-frame marker', () => {
    const jpeg = new Uint8Array([
      0xff, 0xd8, 0xff, 0xe0, 0x00, 0x04, 0x00, 0x00, // APP0
      0xff, 0xc0, 0x00, 0x11, 0x08, 0x00, 0x02, 0x00, 0x03, // SOF0: height 2, width 3
      0x03, 0x01, 0x11, 0x00,
    ]);
    expect(imageDimensions(jpeg, 'jpg')).toEqual({ width: 3, height: 2 });
    expect(imageDimensions(new Uint8Array([0xff, 0xd8, 0xff]), 'jpg')).toBeNull();
  });

  it('detects image kind only when extension and MIME agree', () => {
    expect(detectImageKind(fileOf('photo.JPG', PNG_1X1, 'image/jpeg'))).toBe('jpg');
    expect(detectImageKind(fileOf('photo.jpeg', PNG_1X1))).toBe('jpg');
    expect(detectImageKind(fileOf('pic.png', PNG_1X1, 'image/png'))).toBe('png');
    expect(detectImageKind(fileOf('pic.png', PNG_1X1, 'image/jpeg'))).toBeNull();
    expect(detectImageKind(fileOf('pic.gif', PNG_1X1, 'image/gif'))).toBeNull();
  });
});

describe('file reading and validation', () => {
  it('rejects empty and oversized files before reading', async () => {
    await expect(readFileBytes(fileOf('a.pdf', new Uint8Array()), 10, 'File 1')).rejects.toThrow(
      'File 1 is empty.'
    );
    await expect(
      readFileBytes(fileOf('a.pdf', new Uint8Array(11)), 10, 'File 1')
    ).rejects.toThrow('File 1 is too large');
  });

  it('returns bytes for a valid file', async () => {
    const bytes = await readFileBytes(fileOf('a.pdf', PDF_BYTES), KB, 'File 1');
    expect(Array.from(bytes)).toEqual(Array.from(PDF_BYTES));
  });

  it('validates extension, MIME, and PDF magic before reading a PDF', async () => {
    await expect(
      readPdfBytes(fileOf('a.txt', PDF_BYTES, 'text/plain'), KB, 'File 1')
    ).rejects.toThrow('File 1 is not a PDF file');
    await expect(
      readPdfBytes(fileOf('a.pdf', new TextEncoder().encode('not a pdf'), 'application/pdf'), KB, 'File 1')
    ).rejects.toThrow('File 1 is not a readable PDF');
    const bytes = await readPdfBytes(fileOf('a.pdf', PDF_BYTES, 'application/pdf'), KB, 'File 1');
    expect(hasPdfMagic(bytes)).toBe(true);
    await expect(validatePdfPick(fileOf('a.pdf', PDF_BYTES, 'application/pdf'), KB, 'File 1')).resolves.toBeUndefined();
  });

  it('rejects non-PDF picks at selection time', async () => {
    await expect(validatePdfPick(fileOf('a.docx', PDF_BYTES), KB, 'File 1')).rejects.toThrow(
      'File 1 is not a PDF file'
    );
    await expect(validatePdfPick(fileOf('a.pdf', new Uint8Array()), KB, 'File 1')).rejects.toThrow(
      'File 1 is empty.'
    );
    await expect(
      validatePdfPick(fileOf('a.pdf', new Uint8Array(KB + 1)), KB, 'File 1')
    ).rejects.toThrow('File 1 is too large');
  });
});
