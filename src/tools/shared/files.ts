export const KB = 1024;
export const MB = 1024 * KB;

export function formatBytes(bytes: number): string {
  if (bytes < KB) return `${bytes} B`;
  if (bytes < MB) {
    const kb = bytes / KB;
    return `${kb < 10 ? kb.toFixed(1).replace(/\.0$/, '') : Math.round(kb)} KB`;
  }
  return `${(bytes / MB).toFixed(1).replace(/\.0$/, '')} MB`;
}

const CONTROL_OR_BIDI_RANGES: readonly (readonly [number, number])[] = [
  [0x0000, 0x001f],
  [0x007f, 0x007f],
  [0x202a, 0x202e],
  [0x2066, 0x2069],
];
const ILLEGAL_FILENAME = /[<>:"/\\|?*]/g;

function stripUnsafeChars(value: string): string {
  let out = '';
  for (const char of value) {
    const code = char.codePointAt(0) ?? 0;
    if (CONTROL_OR_BIDI_RANGES.some(([start, end]) => code >= start && code <= end)) continue;
    out += char;
  }
  return out;
}

/** Strips paths, control characters, and illegal filename characters; never returns an empty name. */
export function sanitizeDownloadName(name: string, fallback = 'download'): string {
  const base = name.replace(/\\/g, '/').split('/').pop() ?? '';
  const cleaned = stripUnsafeChars(base)
    .replace(ILLEGAL_FILENAME, '-')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^\.+/, '')
    .trim()
    .slice(0, 100)
    .replace(/[. ]+$/, '');
  return cleaned || fallback;
}

/** Removes the extension so callers can append a known-safe output extension. */
export function sanitizeBaseName(name: string, fallback = 'document'): string {
  const base = name.replace(/\\/g, '/').split('/').pop() ?? '';
  const stem = base.replace(/\.[^.]+$/, '');
  return sanitizeDownloadName(stem, fallback);
}

/** Downloads via a temporary object URL and always schedules revocation. */
export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  try {
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = sanitizeDownloadName(filename);
    anchor.rel = 'noopener';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
