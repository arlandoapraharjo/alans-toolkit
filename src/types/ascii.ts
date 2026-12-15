export type AsciiPresetId =
  | 'off'
  | 'starfield'
  | 'donut'
  | 'matrix'
  | 'waves'
  | 'campfire'
  | 'aurora'
  | 'rain'
  | 'plasma'
  | 'life';

export type AsciiColorMode = 'auto' | 'custom' | 'original';
export type AsciiBgMode = 'theme' | 'adapt' | 'custom';

export interface AsciiSettings {
  activeId: string;
  opacity: number;
  speed: number;
  colorMode: AsciiColorMode;
  customInk: string;
  bgMode: AsciiBgMode;
  customBg: string;
}

export interface ImportedAsciiItem {
  id: string;
  name: string;
  sourceType: 'gif' | 'video' | 'image' | 'text';
  cols: number;
  rows: number;
  fps: number;
  /** Each entry is `cols * rows` characters (row-major). */
  frames: string[];
  /** Optional packed `#rrggbb` colors per frame (`cols * rows` entries, comma-free 6-char hex string). */
  frameColors?: string[];
  suggestedInk: string;
  suggestedBg: string;
  createdAt: number;
}

export interface AsciiCellGrid {
  cols: number;
  rows: number;
  /** Row-major character buffer (length = cols * rows). */
  chars: string[];
  /** Optional per-cell hex color `#rrggbb` (or empty string to use default ink). */
  colors?: string[];
}

export interface AsciiPreset {
  id: Exclude<AsciiPresetId, 'off'>;
  name: string;
  tagline: string;
  suggestedInk: string;
  suggestedBg: string;
  render: (cols: number, rows: number, timeSec: number, state: Record<string, unknown>) => AsciiCellGrid;
}
