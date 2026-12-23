import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  downloadBlob,
  formatBytes,
  sanitizeBaseName,
  sanitizeDownloadName,
} from './files';

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('formatBytes', () => {
  it('formats bytes, KB, and MB with compact rounding', () => {
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(1024)).toBe('1 KB');
    expect(formatBytes(1536)).toBe('1.5 KB');
    expect(formatBytes(15 * 1024)).toBe('15 KB');
    expect(formatBytes(1024 * 1024)).toBe('1 MB');
    expect(formatBytes(2.5 * 1024 * 1024)).toBe('2.5 MB');
  });
});

describe('sanitizeDownloadName', () => {
  it('strips paths, control characters, bidi overrides, and illegal characters', () => {
    expect(sanitizeDownloadName('../../etc/passwd')).toBe('passwd');
    expect(sanitizeDownloadName('C:\\Users\\me\\report.pdf')).toBe('report.pdf');
    expect(sanitizeDownloadName('a\u0000b\u001fc\u202ed\u2066e.pdf')).toBe('abcde.pdf');
    expect(sanitizeDownloadName('bad<>:"|?*name.pdf')).toBe('bad-------name.pdf');
    expect(sanitizeDownloadName('  ...hidden   name.pdf  ')).toBe('hidden name.pdf');
  });

  it('caps length and falls back when nothing usable remains', () => {
    expect(sanitizeDownloadName('x'.repeat(200))).toHaveLength(100);
    expect(sanitizeDownloadName('', 'fallback.pdf')).toBe('fallback.pdf');
    expect(sanitizeDownloadName('...', 'fallback.pdf')).toBe('fallback.pdf');
    expect(sanitizeDownloadName('trailing... ')).toBe('trailing');
  });
});

describe('sanitizeBaseName', () => {
  it('removes the extension and sanitizes the stem', () => {
    expect(sanitizeBaseName('Quarterly Report.PDF')).toBe('Quarterly Report');
    expect(sanitizeBaseName('/tmp/notes.final.pdf')).toBe('notes.final');
    expect(sanitizeBaseName('.pdf', 'document')).toBe('document');
    expect(sanitizeBaseName('', 'document')).toBe('document');
  });
});

describe('downloadBlob', () => {
  it('clicks a sanitized download link and revokes the object URL', () => {
    const createObjectURL = vi.fn(() => 'blob:mock');
    const revokeObjectURL = vi.fn();
    vi.stubGlobal('URL', { createObjectURL, revokeObjectURL });
    vi.useFakeTimers();
    const anchor = { href: '', download: '', rel: '', click: vi.fn(), remove: vi.fn() };
    const appendChild = vi.spyOn(document.body, 'appendChild').mockImplementation(node => node);
    vi.spyOn(document, 'createElement').mockReturnValue(anchor as unknown as HTMLElement);

    downloadBlob(new Blob(['pdf']), '../evil/out.pdf');

    expect(createObjectURL).toHaveBeenCalledOnce();
    expect(anchor.href).toBe('blob:mock');
    expect(anchor.download).toBe('out.pdf');
    expect(anchor.rel).toBe('noopener');
    expect(anchor.click).toHaveBeenCalledOnce();
    expect(anchor.remove).toHaveBeenCalledOnce();
    expect(appendChild).toHaveBeenCalledOnce();
    expect(revokeObjectURL).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1000);
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:mock');
  });
});
