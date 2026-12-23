import { formatBytes } from './files';

export interface ImageDimensions {
  width: number;
  height: number;
}

export function startsWithBytes(bytes: Uint8Array, signature: readonly number[]): boolean {
  if (bytes.length < signature.length) return false;
  return signature.every((value, index) => bytes[index] === value);
}

/** PDF headers may appear within the first 1024 bytes of the file. */
export function hasPdfMagic(bytes: Uint8Array): boolean {
  const limit = Math.min(bytes.length - 5, 1024);
  for (let i = 0; i <= limit; i++) {
    if (
      bytes[i] === 0x25 &&
      bytes[i + 1] === 0x50 &&
      bytes[i + 2] === 0x44 &&
      bytes[i + 3] === 0x46 &&
      bytes[i + 4] === 0x2d
    ) {
      return true;
    }
  }
  return false;
}

export function isJpegMagic(bytes: Uint8Array): boolean {
  return startsWithBytes(bytes, [0xff, 0xd8, 0xff]);
}

export function isPngMagic(bytes: Uint8Array): boolean {
  return startsWithBytes(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
}

export async function readFileBytes(
  file: File,
  maxBytes: number,
  label: string
): Promise<Uint8Array> {
  if (file.size === 0) throw new Error(`${label} is empty.`);
  if (file.size > maxBytes) {
    throw new Error(
      `${label} is too large (${formatBytes(file.size)}). The limit is ${formatBytes(maxBytes)}.`
    );
  }
  let buffer: ArrayBuffer;
  try {
    buffer = await file.arrayBuffer();
  } catch {
    throw new Error(`${label} could not be read. Try choosing it again.`);
  }
  if (buffer.byteLength > maxBytes) {
    throw new Error(`${label} is too large. The limit is ${formatBytes(maxBytes)}.`);
  }
  return new Uint8Array(buffer);
}

export function isPdfCandidate(file: File): boolean {
  const ext = file.name.toLowerCase().split('.').pop() ?? '';
  const mime = file.type.toLowerCase();
  if (ext !== 'pdf') return false;
  return mime === '' || mime === 'application/pdf' || mime === 'application/x-pdf';
}

/** Validates extension/MIME, size, and magic bytes before handing a PDF to a worker. */
export async function readPdfBytes(
  file: File,
  maxBytes: number,
  label: string
): Promise<Uint8Array> {
  if (!isPdfCandidate(file)) {
    throw new Error(`${label} is not a PDF file. Choose a .pdf file.`);
  }
  const bytes = await readFileBytes(file, maxBytes, label);
  if (!hasPdfMagic(bytes)) {
    throw new Error(`${label} is not a readable PDF.`);
  }
  return bytes;
}

/** Reads only the header bytes needed to check the PDF signature at pick time. */
export async function validatePdfPick(file: File, maxBytes: number, label: string): Promise<void> {
  if (!isPdfCandidate(file)) {
    throw new Error(`${label} is not a PDF file. Choose a .pdf file.`);
  }
  if (file.size === 0) throw new Error(`${label} is empty.`);
  if (file.size > maxBytes) {
    throw new Error(
      `${label} is too large (${formatBytes(file.size)}). The limit is ${formatBytes(maxBytes)}.`
    );
  }
  let head: ArrayBuffer;
  try {
    head = await file.slice(0, 1024).arrayBuffer();
  } catch {
    throw new Error(`${label} could not be read. Try choosing it again.`);
  }
  if (!hasPdfMagic(new Uint8Array(head))) {
    throw new Error(`${label} is not a readable PDF.`);
  }
}

export type ImageKind = 'jpg' | 'png';

export function detectImageKind(file: File): ImageKind | null {
  const ext = file.name.toLowerCase().split('.').pop() ?? '';
  const mime = file.type.toLowerCase();
  if (ext === 'jpg' || ext === 'jpeg') {
    return mime === '' || mime === 'image/jpeg' ? 'jpg' : null;
  }
  if (ext === 'png') {
    return mime === '' || mime === 'image/png' ? 'png' : null;
  }
  return null;
}

export function imageDimensions(bytes: Uint8Array, kind: ImageKind): ImageDimensions | null {
  if (kind === 'png') {
    if (!isPngMagic(bytes) || bytes.length < 24) return null;
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const width = view.getUint32(16, false);
    const height = view.getUint32(20, false);
    return width > 0 && height > 0 ? { width, height } : null;
  }
  if (!isJpegMagic(bytes)) return null;
  let offset = 2;
  while (offset + 3 < bytes.length) {
    if (bytes[offset] !== 0xff) {
      offset++;
      continue;
    }
    const marker = bytes[offset + 1] ?? 0;
    if (marker === 0xff) {
      offset++;
      continue;
    }
    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      offset += 2;
      continue;
    }
    if (marker === 0xd9 || marker === 0xda) break;
    const length = ((bytes[offset + 2] ?? 0) << 8) | (bytes[offset + 3] ?? 0);
    if (length < 2) break;
    const isStartOfFrame =
      (marker >= 0xc0 && marker <= 0xc3) ||
      (marker >= 0xc5 && marker <= 0xc7) ||
      (marker >= 0xc9 && marker <= 0xcb) ||
      (marker >= 0xcd && marker <= 0xcf);
    if (isStartOfFrame) {
      if (offset + 8 >= bytes.length) return null;
      const height = ((bytes[offset + 5] ?? 0) << 8) | (bytes[offset + 6] ?? 0);
      const width = ((bytes[offset + 7] ?? 0) << 8) | (bytes[offset + 8] ?? 0);
      return width > 0 && height > 0 ? { width, height } : null;
    }
    offset += 2 + length;
  }
  return null;
}
