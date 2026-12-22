import type { AsciiBgMode, AsciiColorMode, AsciiSettings, ImportedAsciiItem } from '../types/ascii';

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

export function loadAsciiSettings(): AsciiSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_ASCII_SETTINGS;
    const obj = JSON.parse(raw) as Record<string, unknown>;
    const storedInk = isHexColor(obj.customInk) ? obj.customInk : DEFAULT_ASCII_SETTINGS.customInk;
    return {
      activeId: typeof obj.activeId === 'string' && obj.activeId ? obj.activeId : DEFAULT_ASCII_SETTINGS.activeId,
      opacity:
        typeof obj.opacity === 'number' && Number.isFinite(obj.opacity)
          ? Math.max(0.05, Math.min(0.9, obj.opacity))
          : DEFAULT_ASCII_SETTINGS.opacity,
      speed:
        typeof obj.speed === 'number' && Number.isFinite(obj.speed)
          ? Math.max(0.25, Math.min(2.5, obj.speed))
          : DEFAULT_ASCII_SETTINGS.speed,
      colorMode: VALID_COLOR_MODES.find(m => m === obj.colorMode) ?? DEFAULT_ASCII_SETTINGS.colorMode,
      customInk: normalizeAccentInk(storedInk),
      bgMode: VALID_BG_MODES.find(m => m === obj.bgMode) ?? DEFAULT_ASCII_SETTINGS.bgMode,
      customBg: isHexColor(obj.customBg)
        ? normalizeAccentBg(obj.customBg)
        : DEFAULT_ASCII_SETTINGS.customBg,
    };
  } catch {
    return DEFAULT_ASCII_SETTINGS;
  }
}

export function saveAsciiSettings(next: AsciiSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage write errors in restricted contexts
  }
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
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ImportedAsciiItem[]) : [];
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
      const list = (req.result as ImportedAsciiItem[]) ?? [];
      resolve(list.sort((a, b) => b.createdAt - a.createdAt));
    };
    req.onerror = () => resolve([]);
  });
}

export async function saveImportedAsciiItem(item: ImportedAsciiItem): Promise<void> {
  const db = await openDb();
  if (!db) {
    const existing = readFallbackImports().filter(i => i.id !== item.id);
    writeFallbackImports([item, ...existing]);
    return;
  }
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(item);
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
