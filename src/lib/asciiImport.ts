import type { ImportedAsciiItem } from '../types/ascii';
import { DEFAULT_THEME, getTheme, type ThemeId } from './themes';

const ASCII_RAMP = ' .:-=+*#%@';
const MAX_COLS = 80;
const MAX_ROWS = 40;
const MAX_GIF_FRAMES = 90;
const MAX_VIDEO_FRAMES = 72;
const VIDEO_SAMPLE_FPS = 12;

function toHexByte(n: number): string {
  return Math.max(0, Math.min(255, Math.round(n)))
    .toString(16)
    .padStart(2, '0');
}

export function rgbToHex(r: number, g: number, b: number): string {
  return `#${toHexByte(r)}${toHexByte(g)}${toHexByte(b)}`;
}

export function computeGridSize(srcWidth: number, srcHeight: number): { cols: number; rows: number } {
  const safeW = Math.max(1, srcWidth);
  const safeH = Math.max(1, srcHeight);
  // Monospace characters are roughly twice as tall as they are wide.
  const charAspect = 0.52;
  const targetRatio = (safeW / safeH) / charAspect;
  let cols = MAX_COLS;
  let rows = Math.round(cols / Math.max(0.25, targetRatio));
  if (rows > MAX_ROWS) {
    rows = MAX_ROWS;
    cols = Math.max(16, Math.round(rows * targetRatio));
  }
  return {
    cols: Math.max(16, Math.min(MAX_COLS, cols)),
    rows: Math.max(12, Math.min(MAX_ROWS, rows)),
  };
}

export interface SampledAsciiFrame {
  chars: string;
  colors: string;
  bgSample: [number, number, number];
  inkSample: [number, number, number];
}

/** Converts an RGBA pixel buffer (already sized to `cols * rows`) into an ASCII frame and palette hints. */
export function pixelsToAsciiFrame(
  rgba: Uint8ClampedArray,
  cols: number,
  rows: number
): SampledAsciiFrame {
  let chars = '';
  let colors = '';
  let edgeR = 0;
  let edgeG = 0;
  let edgeB = 0;
  let edgeCount = 0;

  let bestInkScore = -1;
  let bestInk: [number, number, number] = [139, 135, 255];

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const i = (y * cols + x) * 4;
      const r = rgba[i] ?? 0;
      const g = rgba[i + 1] ?? 0;
      const b = rgba[i + 2] ?? 0;
      const a = (rgba[i + 3] ?? 255) / 255;

      const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) * a;
      const rampIdx = Math.min(ASCII_RAMP.length - 1, Math.floor((lum / 255) * (ASCII_RAMP.length - 1)));
      chars += a < 0.15 ? ' ' : (ASCII_RAMP[rampIdx] ?? ' ');
      colors += `${toHexByte(r)}${toHexByte(g)}${toHexByte(b)}`;

      if (x === 0 || x === cols - 1 || y === 0 || y === rows - 1) {
        edgeR += r;
        edgeG += g;
        edgeB += b;
        edgeCount++;
      }

      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      const saturation = maxC - minC;
      const score = (lum * 0.6 + saturation * 1.4) * a;
      if (score > bestInkScore) {
        bestInkScore = score;
        bestInk = [r, g, b];
      }
    }
  }

  const bgSample: [number, number, number] = edgeCount
    ? [edgeR / edgeCount, edgeG / edgeCount, edgeB / edgeCount]
    : [15, 15, 17];

  return { chars, colors, bgSample, inkSample: bestInk };
}

function makeId(name: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 24);
  return `import:${slug || 'ascii'}-${Date.now().toString(36)}`;
}

function baseName(fileName: string): string {
  return fileName.replace(/\.[^.]+$/, '').slice(0, 40) || 'Imported ASCII';
}

function padFrameLines(lines: string[], cols: number, rows: number): string {
  let out = '';
  for (let y = 0; y < rows; y++) {
    const line = (lines[y] ?? '').slice(0, cols).padEnd(cols, ' ');
    out += line;
  }
  return out;
}

/** Parses `.txt`, `.json`, or `.cast` (asciinema v2) into an ImportedAsciiItem. */
export function parseAsciiTextFile(
  fileName: string,
  content: string,
  themeId: ThemeId = DEFAULT_THEME
): ImportedAsciiItem {
  const name = baseName(fileName);
  const themePalette = getTheme(themeId).tokens.dark;
  const trimmed = content.trim();
  if (!trimmed) {
    throw new Error('The selected file is empty.');
  }

  let rawFrames: string[] = [];
  let fps = 10;

  if (fileName.toLowerCase().endsWith('.json')) {
    const parsed: unknown = JSON.parse(trimmed);
    if (Array.isArray(parsed)) {
      rawFrames = parsed.filter((f): f is string => typeof f === 'string' && f.length > 0);
    } else if (parsed && typeof parsed === 'object') {
      const obj = parsed as Record<string, unknown>;
      if (Array.isArray(obj.frames)) {
        rawFrames = obj.frames.filter((f): f is string => typeof f === 'string' && f.length > 0);
      }
      if (typeof obj.fps === 'number' && obj.fps > 0 && obj.fps <= 60) {
        fps = obj.fps;
      }
    }
  } else if (fileName.toLowerCase().endsWith('.cast')) {
    const esc = String.fromCharCode(27);
    const ansiRe = new RegExp(`${esc}\\[[0-9;]*[a-zA-Z]`, 'g');
    const lines = trimmed.split(/\r?\n/);
    let acc = '';
    for (let i = 1; i < lines.length; i++) {
      const line = lines[i]?.trim();
      if (!line) continue;
      try {
        const entry: unknown = JSON.parse(line);
        if (Array.isArray(entry) && entry[1] === 'o' && typeof entry[2] === 'string') {
          const clean = entry[2].replace(ansiRe, '');
          if (entry[2].includes(`${esc}[2J`) || entry[2].includes(`${esc}[H`)) {
            if (acc.trim()) rawFrames.push(acc);
            acc = clean;
          } else {
            acc += clean;
          }
        }
      } catch {
        // Ignore malformed cast rows
      }
    }
    if (acc.trim()) rawFrames.push(acc);
  } else {
    // Plain text: split by form-feed or `---` frame separator, else single static frame
    if (trimmed.includes('\f')) {
      rawFrames = trimmed.split(/\r?\n?\f\r?\n?/).filter(f => f.trim().length > 0);
    } else if (/^---$/m.test(trimmed)) {
      rawFrames = trimmed.split(/\r?\n---\r?\n/).filter(f => f.trim().length > 0);
    } else {
      rawFrames = [content.replace(/\r\n/g, '\n')];
    }
  }

  if (!rawFrames.length) {
    throw new Error('No ASCII frames found in that file.');
  }

  const splitFrames = rawFrames.slice(0, MAX_GIF_FRAMES).map(f => f.replace(/\r\n/g, '\n').split('\n'));
  let cols = 1;
  let rows = 1;
  for (const lines of splitFrames) {
    rows = Math.max(rows, Math.min(MAX_ROWS, lines.length));
    for (const line of lines.slice(0, MAX_ROWS)) {
      cols = Math.max(cols, Math.min(MAX_COLS, line.length));
    }
  }

  const frames = splitFrames.map(lines => padFrameLines(lines, cols, rows));
  return {
    id: makeId(name),
    name,
    sourceType: 'text',
    cols,
    rows,
    fps,
    frames,
    suggestedInk: themePalette.accent,
    suggestedBg: themePalette.bg,
    createdAt: Date.now(),
  };
}

interface ImageDecoderLike {
  tracks: { ready: Promise<void>; selectedTrack: { frameCount: number } | null };
  decode: (opts: { frameIndex: number }) => Promise<{ image: VideoFrame; complete: boolean }>;
  close: () => void;
}

async function decodeGifFrames(file: File): Promise<ImportedAsciiItem> {
  const name = baseName(file.name);
  const DecoderCtor = (window as unknown as { ImageDecoder?: new (init: { data: BufferSource; type: string }) => ImageDecoderLike }).ImageDecoder;

  if (DecoderCtor) {
    const buffer = await file.arrayBuffer();
    const decoder = new DecoderCtor({ data: buffer, type: file.type || 'image/gif' });
    try {
      await decoder.tracks.ready;
      const total = Math.max(1, decoder.tracks.selectedTrack?.frameCount ?? 1);
      const step = Math.max(1, Math.ceil(total / MAX_GIF_FRAMES));

      const first = await decoder.decode({ frameIndex: 0 });
      const { cols, rows } = computeGridSize(first.image.displayWidth, first.image.displayHeight);
      const canvas = document.createElement('canvas');
      canvas.width = cols;
      canvas.height = rows;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) throw new Error('Canvas 2D context unavailable.');

      const frames: string[] = [];
      const frameColors: string[] = [];
      let totalDurationUs = 0;
      let firstSample: SampledAsciiFrame | null = null;

      const processFrame = (img: VideoFrame) => {
        ctx.clearRect(0, 0, cols, rows);
        ctx.drawImage(img, 0, 0, cols, rows);
        const data = ctx.getImageData(0, 0, cols, rows).data;
        const sampled = pixelsToAsciiFrame(data, cols, rows);
        if (!firstSample) firstSample = sampled;
        frames.push(sampled.chars);
        frameColors.push(sampled.colors);
        totalDurationUs += img.duration ?? 80_000;
        img.close();
      };

      processFrame(first.image);
      for (let idx = step; idx < total; idx += step) {
        const res = await decoder.decode({ frameIndex: idx });
        processFrame(res.image);
      }

      const avgSec = totalDurationUs / Math.max(1, frames.length) / 1_000_000;
      const fps = Math.max(4, Math.min(24, Math.round(1 / Math.max(0.04, avgSec))));
      const bg = firstSample!.bgSample;
      const ink = firstSample!.inkSample;

      return {
        id: makeId(name),
        name,
        sourceType: 'gif',
        cols,
        rows,
        fps,
        frames,
        frameColors,
        suggestedBg: rgbToHex(bg[0], bg[1], bg[2]),
        suggestedInk: rgbToHex(ink[0], ink[1], ink[2]),
        createdAt: Date.now(),
      };
    } finally {
      decoder.close();
    }
  }

  // Fallback for browsers without ImageDecoder: static image snapshot
  return decodeStaticImage(file, 'gif');
}

async function decodeStaticImage(
  file: File,
  sourceType: 'gif' | 'image' = 'image'
): Promise<ImportedAsciiItem> {
  const name = baseName(file.name);
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('Could not load image file.'));
    });

    const { cols, rows } = computeGridSize(img.naturalWidth, img.naturalHeight);
    const canvas = document.createElement('canvas');
    canvas.width = cols;
    canvas.height = rows;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new Error('Canvas 2D context unavailable.');
    ctx.drawImage(img, 0, 0, cols, rows);
    const sampled = pixelsToAsciiFrame(ctx.getImageData(0, 0, cols, rows).data, cols, rows);

    return {
      id: makeId(name),
      name,
      sourceType,
      cols,
      rows,
      fps: 1,
      frames: [sampled.chars],
      frameColors: [sampled.colors],
      suggestedBg: rgbToHex(sampled.bgSample[0], sampled.bgSample[1], sampled.bgSample[2]),
      suggestedInk: rgbToHex(sampled.inkSample[0], sampled.inkSample[1], sampled.inkSample[2]),
      createdAt: Date.now(),
    };
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function decodeVideoFrames(file: File): Promise<ImportedAsciiItem> {
  const name = baseName(file.name);
  const url = URL.createObjectURL(file);
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.preload = 'auto';
  video.src = url;

  try {
    await new Promise<void>((resolve, reject) => {
      video.onloadedmetadata = () => resolve();
      video.onerror = () => reject(new Error('Could not decode that video format in this browser.'));
    });

    const duration = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 1;
    const clipSec = Math.min(duration, MAX_VIDEO_FRAMES / VIDEO_SAMPLE_FPS);
    const count = Math.max(1, Math.min(MAX_VIDEO_FRAMES, Math.round(clipSec * VIDEO_SAMPLE_FPS)));
    const { cols, rows } = computeGridSize(video.videoWidth, video.videoHeight);

    const canvas = document.createElement('canvas');
    canvas.width = cols;
    canvas.height = rows;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new Error('Canvas 2D context unavailable.');

    const frames: string[] = [];
    const frameColors: string[] = [];
    let firstSample: SampledAsciiFrame | null = null;

    for (let i = 0; i < count; i++) {
      const targetTime = count === 1 ? 0 : (i / (count - 1)) * clipSec;
      await new Promise<void>(resolve => {
        const onSeeked = () => {
          video.removeEventListener('seeked', onSeeked);
          resolve();
        };
        video.addEventListener('seeked', onSeeked);
        video.currentTime = targetTime;
      });
      ctx.clearRect(0, 0, cols, rows);
      ctx.drawImage(video, 0, 0, cols, rows);
      const sampled = pixelsToAsciiFrame(ctx.getImageData(0, 0, cols, rows).data, cols, rows);
      if (!firstSample) firstSample = sampled;
      frames.push(sampled.chars);
      frameColors.push(sampled.colors);
    }

    const bg = firstSample!.bgSample;
    const ink = firstSample!.inkSample;
    return {
      id: makeId(name),
      name,
      sourceType: 'video',
      cols,
      rows,
      fps: VIDEO_SAMPLE_FPS,
      frames,
      frameColors,
      suggestedBg: rgbToHex(bg[0], bg[1], bg[2]),
      suggestedInk: rgbToHex(ink[0], ink[1], ink[2]),
      createdAt: Date.now(),
    };
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Imports a GIF, video, image, or ASCII text/JSON/cast file into a lightweight frame item. */
export async function importAsciiFile(
  file: File,
  themeId: ThemeId = DEFAULT_THEME
): Promise<ImportedAsciiItem> {
  const lower = file.name.toLowerCase();
  const type = file.type.toLowerCase();

  if (type === 'image/gif' || lower.endsWith('.gif')) {
    return decodeGifFrames(file);
  }
  if (type.startsWith('video/') || /\.(mp4|webm|mov|m4v)$/.test(lower)) {
    return decodeVideoFrames(file);
  }
  if (type.startsWith('image/') || /\.(png|jpe?g|webp|bmp)$/.test(lower)) {
    return decodeStaticImage(file, 'image');
  }
  if (/\.(txt|json|cast)$/.test(lower) || type.startsWith('text/')) {
    return parseAsciiTextFile(file.name, await file.text(), themeId);
  }

  throw new Error('Unsupported file type. Use .gif, .mp4, .webm, .png, .jpg, .txt, .json, or .cast.');
}
