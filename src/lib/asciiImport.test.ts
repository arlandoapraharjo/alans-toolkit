import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  computeGridSize,
  importAsciiFile,
  parseAsciiTextFile,
  pixelsToAsciiFrame,
  rgbToHex,
} from './asciiImport';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  delete (window as unknown as { ImageDecoder?: unknown }).ImageDecoder;
});

describe('asciiImport', () => {
  it('computes aspect-corrected monospace grid dimensions within bounds', () => {
    const wide = computeGridSize(1920, 1080);
    expect(wide.cols).toBeLessThanOrEqual(80);
    expect(wide.rows).toBeLessThanOrEqual(40);
    expect(wide.cols).toBeGreaterThan(wide.rows);

    const tall = computeGridSize(100, 1000);
    expect(tall).toEqual({ cols: 16, rows: 40 });
    expect(computeGridSize(0, 0).cols).toBeLessThanOrEqual(80);
  });

  it('samples RGBA pixels into ASCII characters and palette hints', () => {
    // 2x2 grid: bright green center/top-left pixel, dark corner pixels
    const rgba = new Uint8ClampedArray([
      20, 240, 80, 255, 10, 15, 20, 255,
      10, 15, 20, 255, 10, 15, 20, 255,
    ]);
    const frame = pixelsToAsciiFrame(rgba, 2, 2);
    expect(frame.chars.length).toBe(4);
    expect(frame.chars[0]).not.toBe(' ');
    expect(frame.colors.length).toBe(24);
    expect(frame.inkSample[1]).toBe(240);

    const transparent = pixelsToAsciiFrame(new Uint8ClampedArray([10, 20, 30, 0]), 1, 1);
    expect(transparent.chars).toBe(' ');
    expect(transparent.colors).toBe('0a141e');

    const empty = pixelsToAsciiFrame(new Uint8ClampedArray(), 0, 0);
    expect(empty.chars).toBe('');
    expect(empty.bgSample).toEqual([15, 15, 17]);
  });

  it('formats and clamps RGB values as hex', () => {
    expect(rgbToHex(300, -5, 15.6)).toBe('#ff0010');
    expect(rgbToHex(0, 0, 0)).toBe('#000000');
  });

  it('parses multi-frame .txt, .json, and .cast ASCII files', () => {
    const txt = parseAsciiTextFile('wave.txt', '~~\n--\n---\n--\n~~');
    expect(txt.frames.length).toBe(2);
    expect(txt.cols).toBe(2);
    expect(txt.rows).toBe(2);

    const duneTxt = parseAsciiTextFile('wave.txt', '~~', 'dune');
    expect(duneTxt.suggestedInk).toBe('#e89b4a');
    expect(duneTxt.suggestedBg).toBe('#1a130d');

    const json = parseAsciiTextFile('spin.json', JSON.stringify({ fps: 15, frames: ['|', '/'] }));
    expect(json.fps).toBe(15);
    expect(json.frames).toEqual(['|', '/']);

    const jsonArray = parseAsciiTextFile('frames.json', JSON.stringify(['a', 'b', 5, '']));
    expect(jsonArray.frames).toEqual(['a', 'b']);
    expect(jsonArray.fps).toBe(10);

    const cast = parseAsciiTextFile(
      'term.cast',
      [
        JSON.stringify({ version: 2, width: 10, height: 2 }),
        'not json',
        JSON.stringify([0.1, 'i', 'ignored']),
        JSON.stringify([0.1, 'o', '\x1b[2Jhello']),
        JSON.stringify([0.2, 'o', '\x1b[2Jworld']),
        JSON.stringify([0.3, 'o', '\x1b[H']),
      ].join('\n')
    );
    expect(cast.frames.length).toBe(2);
  });

  it('parses form-feed and plain text frames, caps frame count, and clamps grid size', () => {
    const formFeed = parseAsciiTextFile('pages.txt', 'ab\f c');
    expect(formFeed.frames).toEqual(['ab', ' c']);
    expect(formFeed.cols).toBe(2);
    expect(formFeed.rows).toBe(1);

    const many = parseAsciiTextFile('many.txt', Array.from({ length: 100 }, () => 'x').join('\f'));
    expect(many.frames).toHaveLength(90);

    const big = parseAsciiTextFile(
      'big.txt',
      Array.from({ length: 50 }, () => 'y'.repeat(100)).join('\n')
    );
    expect(big.cols).toBe(80);
    expect(big.rows).toBe(40);
    expect(big.frames[0]).toHaveLength(80 * 40);
  });

  it('rejects empty or frameless text imports', () => {
    expect(() => parseAsciiTextFile('empty.txt', '   ')).toThrow('The selected file is empty.');
    expect(() => parseAsciiTextFile('none.json', JSON.stringify({ fps: 5 }))).toThrow(
      'No ASCII frames found in that file.'
    );
    expect(() => parseAsciiTextFile('bad.json', 'not json')).toThrow();
  });
});

function mockCanvas(options: { nullContext?: boolean } = {}) {
  const pixels = new Uint8ClampedArray(80 * 40 * 4);
  const ctx = {
    clearRect: vi.fn(),
    drawImage: vi.fn(),
    getImageData: vi.fn((_x: number, _y: number, w: number, h: number) => ({
      data: pixels.subarray(0, w * h * 4),
    })),
  };
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation((() =>
    options.nullContext ? null : ctx
  ) as unknown as HTMLCanvasElement['getContext']);
  return ctx;
}

function stubImage(outcome: 'load' | 'error') {
  class FakeImage {
    naturalWidth = 10;
    naturalHeight = 10;
    onload: (() => void) | null = null;
    onerror: (() => void) | null = null;
    set src(_value: string) {
      queueMicrotask(() => {
        if (outcome === 'load') this.onload?.();
        else this.onerror?.();
      });
    }
  }
  vi.stubGlobal('Image', FakeImage);
}

function stubObjectUrl() {
  const createObjectURL = vi.fn(() => 'blob:ascii');
  const revokeObjectURL = vi.fn();
  vi.stubGlobal('URL', { createObjectURL, revokeObjectURL });
  return { createObjectURL, revokeObjectURL };
}

function gifFile() {
  return new File(['GIF89a'], 'anim.gif', { type: 'image/gif' });
}

describe('importAsciiFile dispatch', () => {
  it('rejects unsupported types and imports plain text files', async () => {
    await expect(
      importAsciiFile(new File(['x'], 'archive.zip', { type: 'application/zip' }))
    ).rejects.toThrow('Unsupported file type');
    const item = await importAsciiFile(new File(['hi'], 'hello.txt', { type: 'text/plain' }));
    expect(item.sourceType).toBe('text');
    expect(item.frames).toEqual(['hi']);
  });

  it('imports a static image through the fallback image decoder and revokes its URL', async () => {
    mockCanvas();
    stubImage('load');
    const { revokeObjectURL } = stubObjectUrl();
    const item = await importAsciiFile(new File(['png'], 'photo.png', { type: 'image/png' }));
    expect(item.sourceType).toBe('image');
    expect(item.frames).toHaveLength(1);
    expect(item.frameColors).toHaveLength(1);
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:ascii');
  });

  it('reports image load failures and unavailable canvas contexts', async () => {
    stubObjectUrl();
    mockCanvas();
    stubImage('error');
    await expect(
      importAsciiFile(new File(['png'], 'bad.png', { type: 'image/png' }))
    ).rejects.toThrow('Could not load image file.');

    stubImage('load');
    mockCanvas({ nullContext: true });
    await expect(
      importAsciiFile(new File(['png'], 'photo.png', { type: 'image/png' }))
    ).rejects.toThrow('Canvas 2D context unavailable.');
  });
});

describe('GIF decoding', () => {
  it('uses ImageDecoder when available and samples frames', async () => {
    mockCanvas();
    const closeDecoder = vi.fn();
    const frameClose = vi.fn();
    class FakeImageDecoder {
      tracks = { ready: Promise.resolve(), selectedTrack: { frameCount: 3 } };
      decode = vi.fn(async () => ({
        image: {
          displayWidth: 10,
          displayHeight: 10,
          duration: 80_000,
          close: frameClose,
        },
        complete: true,
      }));
      close = closeDecoder;
    }
    vi.stubGlobal('ImageDecoder', FakeImageDecoder);
    vi.stubGlobal('window', Object.assign(window, { ImageDecoder: FakeImageDecoder }));

    const item = await importAsciiFile(gifFile());
    expect(item.sourceType).toBe('gif');
    expect(item.frames).toHaveLength(3);
    expect(item.frameColors).toHaveLength(3);
    expect(item.fps).toBe(13);
    expect(frameClose).toHaveBeenCalledTimes(3);
    expect(closeDecoder).toHaveBeenCalledOnce();
  });

  it('falls back to a static snapshot when ImageDecoder is unavailable', async () => {
    mockCanvas();
    stubImage('load');
    stubObjectUrl();
    const item = await importAsciiFile(gifFile());
    expect(item.sourceType).toBe('gif');
    expect(item.frames).toHaveLength(1);
  });

  it('fails clearly when the decoder cannot provide a canvas', async () => {
    mockCanvas({ nullContext: true });
    class FakeImageDecoder {
      tracks = { ready: Promise.resolve(), selectedTrack: { frameCount: 1 } };
      decode = vi.fn(async () => ({
        image: { displayWidth: 10, displayHeight: 10, duration: 80_000, close: vi.fn() },
        complete: true,
      }));
      close = vi.fn();
    }
    vi.stubGlobal('ImageDecoder', FakeImageDecoder);
    vi.stubGlobal('window', Object.assign(window, { ImageDecoder: FakeImageDecoder }));
    await expect(importAsciiFile(gifFile())).rejects.toThrow('Canvas 2D context unavailable.');
  });
});

class FakeVideo {
  duration = 1;
  videoWidth = 10;
  videoHeight = 10;
  muted = false;
  playsInline = false;
  preload = '';
  onloadedmetadata: (() => void) | null = null;
  onerror: (() => void) | null = null;
  private listeners = new Map<string, Set<() => void>>();
  private current = 0;

  constructor(private outcome: 'load' | 'error') {}

  set src(_value: string) {
    queueMicrotask(() => {
      if (this.outcome === 'load') this.onloadedmetadata?.();
      else this.onerror?.();
    });
  }

  addEventListener(type: string, listener: () => void) {
    const set = this.listeners.get(type) ?? new Set();
    set.add(listener);
    this.listeners.set(type, set);
  }

  removeEventListener(type: string, listener: () => void) {
    this.listeners.get(type)?.delete(listener);
  }

  get currentTime() {
    return this.current;
  }

  set currentTime(value: number) {
    this.current = value;
    queueMicrotask(() => {
      for (const listener of this.listeners.get('seeked') ?? []) listener();
    });
  }
}

function mockVideo(outcome: 'load' | 'error') {
  const video = new FakeVideo(outcome);
  const original = document.createElement.bind(document);
  vi.spyOn(document, 'createElement').mockImplementation(((
    tag: string,
    options?: ElementCreationOptions
  ) => {
    if (tag === 'video') return video as unknown as HTMLElement;
    return original(tag, options);
  }) as typeof document.createElement);
}

describe('video decoding', () => {
  it('samples frames from a video and revokes its object URL', async () => {
    mockCanvas();
    mockVideo('load');
    const { revokeObjectURL } = stubObjectUrl();
    const item = await importAsciiFile(new File(['mp4'], 'clip.mp4', { type: 'video/mp4' }));
    expect(item.sourceType).toBe('video');
    expect(item.frames).toHaveLength(12);
    expect(item.fps).toBe(12);
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:ascii');
  });

  it('reports video decode and canvas errors', async () => {
    stubObjectUrl();
    mockCanvas();
    mockVideo('error');
    await expect(
      importAsciiFile(new File(['mp4'], 'clip.mp4', { type: 'video/mp4' }))
    ).rejects.toThrow('Could not decode that video format in this browser.');

    vi.restoreAllMocks();
    mockVideo('load');
    mockCanvas({ nullContext: true });
    await expect(
      importAsciiFile(new File(['mp4'], 'clip.mp4', { type: 'video/mp4' }))
    ).rejects.toThrow('Canvas 2D context unavailable.');
  });
});
