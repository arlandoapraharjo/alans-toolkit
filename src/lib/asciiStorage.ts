import type { AsciiBgMode, AsciiColorMode, AsciiSettings, ImportedAsciiItem } from '../types/ascii';
import { DEFAULT_THEME, getTheme, type ThemeId } from './themes';

const SETTINGS_KEY = 'oc.ascii.v1';
const FALLBACK_IMPORTS_KEY = 'oc.ascii.imports.v1';
const DB_NAME = 'oc-ascii-gallery';
const STORE_NAME = 'items';

export const DEFAULT_ASCII_SETTINGS: AsciiSettings = {
  activeId: 'starfield',
  opacity: 0.14,
  speed: 1,
  colorMode: 'auto',
  customInk: '#f5d547',
  bgMode: 'theme',
  customBg: '#0b1320',
};

export function defaultAsciiSettings(themeId: ThemeId = DEFAULT_THEME): AsciiSettings {
  const palette = getTheme(themeId).tokens.dark;
  return {
    ...DEFAULT_ASCII_SETTINGS,
    customInk: palette.accent,
    customBg: palette.bg,
  };
}

const VALID_COLOR_MODES: AsciiColorMode[] = ['auto', 'custom', 'original'];
const VALID_BG_MODES: AsciiBgMode[] = ['theme', 'adapt', 'custom'];
// Old purple and blue accent defaults should follow the current yellow accent.
const LEGACY_ACCENT_INKS = new Set([
  '#8b87ff',
  '#a5a1ff',
  '#524ec4',
  '#4541ad',
  '#7aa2f7',
  '#9db8f5',
]);

function isHexColor(v: unknown): v is string {
  return typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v);
}

// Retired background swatches and the old default map to the blue-family set.
const LEGACY_ACCENT_BGS: Record<string, string> = {
  '#0b1020': '#0b1320',
  '#0f0f11': '#0b1320',
  '#07131e': '#081320',
  '#051108': '#12233d',
  '#160b07': '#1e3a5f',
  '#f5f3ee': '#edf2f9',
};

export function normalizeAccentInk(ink: string): string {
  return LEGACY_ACCENT_INKS.has(ink.toLowerCase()) ? DEFAULT_ASCII_SETTINGS.customInk : ink;
}

export function normalizeAccentBg(bg: string): string {
  return LEGACY_ACCENT_BGS[bg.toLowerCase()] ?? bg;
}

export function loadAsciiSettings(themeId: ThemeId = DEFAULT_THEME): AsciiSettings {
  const defaults = defaultAsciiSettings(themeId);
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return defaults;
    const obj = JSON.parse(raw) as Record<string, unknown>;
    const storedInk = isHexColor(obj.customInk) ? obj.customInk : defaults.customInk;
    return {
      activeId: typeof obj.activeId === 'string' && obj.activeId ? obj.activeId : defaults.activeId,
      opacity:
        typeof obj.opacity === 'number' && Number.isFinite(obj.opacity)
          ? Math.max(0.05, Math.min(0.9, obj.opacity))
          : defaults.opacity,
      speed:
        typeof obj.speed === 'number' && Number.isFinite(obj.speed)
          ? Math.max(0.25, Math.min(2.5, obj.speed))
          : defaults.speed,
      colorMode: VALID_COLOR_MODES.find(m => m === obj.colorMode) ?? defaults.colorMode,
      customInk: normalizeAccentInk(storedInk),
      bgMode: VALID_BG_MODES.find(m => m === obj.bgMode) ?? defaults.bgMode,
      customBg: isHexColor(obj.customBg)
        ? normalizeAccentBg(obj.customBg)
        : defaults.customBg,
    };
  } catch {
    return defaults;
  }
}

export function saveAsciiSettings(next: AsciiSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage write errors in restricted contexts
  }
}

const MAX_IMPORTED_ITEMS = 50;
const MAX_FRAMES = 90;
const MAX_COLS = 80;
const MAX_ROWS = 40;
const SOURCE_TYPES: readonly ImportedAsciiItem['sourceType'][] = ['gif', 'video', 'image', 'text'];
const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;
const PACKED_COLORS = /^[0-9a-fA-F]+$/;

/** Validates and rebuilds a stored/imported ASCII item; returns null for anything malformed. */
export function normalizeImportedAsciiItem(input: unknown): ImportedAsciiItem | null {
  if (!input || typeof input !== 'object') return null;
  const raw = input as Record<string, unknown>;
  const id = typeof raw.id === 'string' ? raw.id.trim().slice(0, 120) : '';
  const name = typeof raw.name === 'string' ? raw.name.trim().slice(0, 80) : '';
  if (!id || !name) return null;
  const sourceType = SOURCE_TYPES.find(type => type === raw.sourceType);
  if (!sourceType) return null;
  const cols = raw.cols;
  const rows = raw.rows;
  if (typeof cols !== 'number' || !Number.isInteger(cols) || cols < 1 || cols > MAX_COLS) return null;
  if (typeof rows !== 'number' || !Number.isInteger(rows) || rows < 1 || rows > MAX_ROWS) return null;
  if (!Array.isArray(raw.frames) || raw.frames.length === 0 || raw.frames.length > MAX_FRAMES) {
    return null;
  }
  const cellCount = cols * rows;
  const frames: string[] = [];
  for (const frame of raw.frames) {
    if (typeof frame !== 'string' || frame.length !== cellCount) return null;
    frames.push(frame);
  }
  const fps =
    typeof raw.fps === 'number' && Number.isFinite(raw.fps)
      ? Math.max(1, Math.min(60, raw.fps))
      : 10;
  let frameColors: string[] | undefined;
  if (Array.isArray(raw.frameColors) && raw.frameColors.length === frames.length) {
    const colorLength = cellCount * 6;
    if (
      raw.frameColors.every(
        color =>
          typeof color === 'string' &&
          color.length === colorLength &&
          PACKED_COLORS.test(color)
      )
    ) {
      frameColors = raw.frameColors as string[];
    }
  }
  return {
    id,
    name,
    sourceType,
    cols,
    rows,
    fps,
    frames,
    ...(frameColors ? { frameColors } : {}),
    suggestedInk:
      typeof raw.suggestedInk === 'string' && HEX_COLOR.test(raw.suggestedInk)
        ? raw.suggestedInk
        : DEFAULT_ASCII_SETTINGS.customInk,
    suggestedBg:
      typeof raw.suggestedBg === 'string' && HEX_COLOR.test(raw.suggestedBg)
        ? raw.suggestedBg
        : DEFAULT_ASCII_SETTINGS.customBg,
    createdAt:
      typeof raw.createdAt === 'number' && Number.isFinite(raw.createdAt) ? raw.createdAt : 0,
  };
}

function normalizeImportedList(input: unknown): ImportedAsciiItem[] {
  if (!Array.isArray(input)) return [];
  return input
    .slice(0, MAX_IMPORTED_ITEMS)
    .map(normalizeImportedAsciiItem)
    .filter((item): item is ImportedAsciiItem => item !== null)
    .sort((a, b) => b.createdAt - a.createdAt);
}

function openDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise(resolve => {
    try {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(STORE_NAME)) {
          req.result.createObjectStore(STORE_NAME, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

function readFallbackImports(): ImportedAsciiItem[] {
  try {
    const raw = localStorage.getItem(FALLBACK_IMPORTS_KEY);
    if (!raw) return [];
    return normalizeImportedList(JSON.parse(raw));
  } catch {
    return [];
  }
}

function writeFallbackImports(items: ImportedAsciiItem[]): void {
  try {
    localStorage.setItem(FALLBACK_IMPORTS_KEY, JSON.stringify(items));
  } catch {
    // Ignore quota failures
  }
}

export async function loadImportedAsciiItems(): Promise<ImportedAsciiItem[]> {
  const db = await openDb();
  if (!db) return readFallbackImports();
  return new Promise(resolve => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).getAll();
    req.onsuccess = () => {
      resolve(normalizeImportedList(req.result));
    };
    req.onerror = () => resolve([]);
  });
}

export async function saveImportedAsciiItem(item: ImportedAsciiItem): Promise<void> {
  const normalized = normalizeImportedAsciiItem(item);
  if (!normalized) throw new Error('Could not save ASCII art.');
  const db = await openDb();
  if (!db) {
    const existing = readFallbackImports().filter(i => i.id !== normalized.id);
    writeFallbackImports([normalized, ...existing].slice(0, MAX_IMPORTED_ITEMS));
    return;
  }
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(normalized);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Could not save ASCII art.'));
  });
}

export async function deleteImportedAsciiItem(id: string): Promise<void> {
  const db = await openDb();
  if (!db) {
    writeFallbackImports(readFallbackImports().filter(i => i.id !== id));
    return;
  }
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Could not delete ASCII art.'));
  });
}
