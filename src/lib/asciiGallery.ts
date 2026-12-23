import type { CSSProperties } from 'react';
import type {
  AsciiCellGrid,
  AsciiPreset,
  AsciiPresetId,
  AsciiSettings,
  ImportedAsciiItem,
} from '../types/ascii';
import { normalizeAccentBg, normalizeAccentInk } from './asciiStorage';
import { DEFAULT_THEME, getTheme, type ThemeId } from './themes';

const RAMP = ' .:-=+*#%@';
const DONUT_RAMP = '.,-~:;=!*#$@';

function makeGrid(cols: number, rows: number): AsciiCellGrid {
  return {
    cols,
    rows,
    chars: new Array<string>(cols * rows).fill(' '),
  };
}

function hash2d(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

export const ASCII_PRESETS: AsciiPreset[] = [
  {
    id: 'starfield',
    name: 'Starfield',
    tagline: 'Calm 3D warp drift',
    suggestedInk: '#f5d547',
    suggestedBg: '#080e1a',
    render(cols, rows, t, state) {
      const grid = makeGrid(cols, rows);
      type Star = { x: number; y: number; z: number };
      let stars = state.stars as Star[] | undefined;
      if (!stars) {
        stars = Array.from({ length: 140 }, (_, i) => ({
          x: (hash2d(i, 1) - 0.5) * 2,
          y: (hash2d(i, 2) - 0.5) * 2,
          z: 0.1 + hash2d(i, 3) * 0.9,
        }));
        state.stars = stars;
      }
      const prevT = (state.prevT as number | undefined) ?? t;
      const dt = Math.min(0.1, Math.max(0, t - prevT));
      state.prevT = t;

      const cx = cols / 2;
      const cy = rows / 2;
      for (const s of stars) {
        s.z -= dt * 0.24;
        if (s.z <= 0.03) s.z += 0.97;
        const px = Math.floor(cx + (s.x / s.z) * cx * 0.6);
        const py = Math.floor(cy + (s.y / s.z) * cy * 0.6);
        if (px < 0 || px >= cols || py < 0 || py >= rows) continue;
        const ch = s.z < 0.22 ? '@' : s.z < 0.42 ? '*' : s.z < 0.68 ? '+' : '.';
        grid.chars[py * cols + px] = ch;
      }
      return grid;
    },
  },
  {
    id: 'donut',
    name: '3D Donut',
    tagline: 'Classic spinning torus',
    suggestedInk: '#f0b35e',
    suggestedBg: '#0c1220',
    render(cols, rows, t) {
      const grid = makeGrid(cols, rows);
      const zbuf = new Float32Array(cols * rows);
      const A = t * 1.1;
      const B = t * 0.55;
      const cosA = Math.cos(A);
      const sinA = Math.sin(A);
      const cosB = Math.cos(B);
      const sinB = Math.sin(B);
      const scaleX = Math.min(cols * 0.62, rows * 1.25);
      const scaleY = scaleX * 0.5;

      for (let theta = 0; theta < 6.28; theta += 0.1) {
        const cosT = Math.cos(theta);
        const sinT = Math.sin(theta);
        for (let phi = 0; phi < 6.28; phi += 0.04) {
          const cosP = Math.cos(phi);
          const sinP = Math.sin(phi);
          const circleX = 2 + cosT;
          const circleY = sinT;

          const x = circleX * (cosB * cosP + sinA * sinB * sinP) - circleY * cosA * sinB;
          const y = circleX * (sinB * cosP - sinA * cosB * sinP) + circleY * cosA * cosB;
          const z = 5 + cosA * circleX * sinP + circleY * sinA;
          const ooz = 1 / z;

          const xp = Math.floor(cols / 2 + scaleX * ooz * x);
          const yp = Math.floor(rows / 2 - scaleY * ooz * y);
          if (xp < 0 || xp >= cols || yp < 0 || yp >= rows) continue;

          const L =
            cosP * cosT * sinB -
            cosA * cosT * sinP -
            sinA * sinT +
            cosB * (cosA * sinT - cosT * sinA * sinP);
          if (L > 0) {
            const idx = yp * cols + xp;
            if (ooz > (zbuf[idx] ?? 0)) {
              zbuf[idx] = ooz;
              const lum = Math.min(DONUT_RAMP.length - 1, Math.floor(L * 8));
              grid.chars[idx] = DONUT_RAMP[lum] ?? '@';
            }
          }
        }
      }
      return grid;
    },
  },
  {
    id: 'matrix',
    name: 'Matrix Rain',
    tagline: 'Cascading digital glyphs',
    suggestedInk: '#3fb950',
    suggestedBg: '#071421',
    render(cols, rows, t, state) {
      const grid = makeGrid(cols, rows);
      const glyphs = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ$+-*/=<>#';
      let drops = state.drops as number[] | undefined;
      if (!drops || drops.length !== cols) {
        drops = Array.from({ length: cols }, (_, i) => Math.floor(hash2d(i, 7) * rows));
        state.drops = drops;
      }
      const prevT = (state.prevT as number | undefined) ?? t;
      const step = Math.max(0.25, (t - prevT) * 14);
      state.prevT = t;

      for (let x = 0; x < cols; x++) {
        if (x % 2 === 1 && cols > 30) continue;
        drops[x] = (drops[x] ?? 0) + step * (0.6 + hash2d(x, 3) * 0.8);
        if ((drops[x] ?? 0) > rows + 10) {
          drops[x] = -Math.floor(hash2d(x, Math.floor(t * 10)) * 8);
        }
        const head = Math.floor(drops[x] ?? 0);
        const tailLen = 8 + Math.floor(hash2d(x, 9) * 8);
        for (let k = 0; k < tailLen; k++) {
          const y = head - k;
          if (y < 0 || y >= rows) continue;
          const gIdx = Math.floor(hash2d(x * 31 + y, Math.floor(t * 6) + k) * glyphs.length);
          grid.chars[y * cols + x] = glyphs[gIdx] ?? '1';
        }
      }
      return grid;
    },
  },
  {
    id: 'waves',
    name: 'Ocean Waves',
    tagline: 'Layered rolling tide',
    suggestedInk: '#60a5fa',
    suggestedBg: '#071320',
    render(cols, rows, t) {
      const grid = makeGrid(cols, rows);
      const waveRamp = ' .~=-~≈#';
      for (let y = 0; y < rows; y++) {
        const ny = y / Math.max(1, rows - 1);
        for (let x = 0; x < cols; x++) {
          const nx = x / Math.max(1, cols);
          const h1 = Math.sin(nx * 8 + t * 1.6) * 0.14;
          const h2 = Math.cos(nx * 14 - t * 1.1 + y * 0.25) * 0.08;
          const h3 = Math.sin((nx + ny) * 10 + t * 0.8) * 0.05;
          const surface = 0.42 + h1 + h2 + h3;
          if (ny < surface - 0.06) continue;
          const depth = Math.min(1, Math.max(0, (ny - surface + 0.06) * 2.2));
          const crest = Math.abs(ny - surface) < 0.045;
          if (crest) {
            grid.chars[y * cols + x] = '~';
          } else {
            const idx = Math.min(waveRamp.length - 1, Math.floor(depth * (waveRamp.length - 1)));
            grid.chars[y * cols + x] = waveRamp[idx] ?? '~';
          }
        }
      }
      return grid;
    },
  },
  {
    id: 'campfire',
    name: 'Campfire',
    tagline: 'Rising embers and glow',
    suggestedInk: '#ff7b47',
    suggestedBg: '#0d1220',
    render(cols, rows, t) {
      const grid = makeGrid(cols, rows);
      const fireRamp = ' .:+*#%@';
      const cx = cols / 2;
      const spread = Math.max(8, cols * 0.28);
      for (let y = 0; y < rows; y++) {
        const fromBottom = 1 - y / Math.max(1, rows - 1);
        for (let x = 0; x < cols; x++) {
          const dist = Math.abs(x - cx) / spread;
          if (dist > 1.35) continue;
          const turbulence =
            Math.sin(x * 0.35 + t * 5) * 0.18 +
            Math.cos(y * 0.5 + t * 7.5 + x * 0.15) * 0.18 +
            (hash2d(x, y + Math.floor(t * 14)) - 0.5) * 0.22;
          const heat = (1 - fromBottom * 1.12) * (1 - dist * 0.85) + turbulence * (1 - fromBottom * 0.5);
          if (heat <= 0.14) continue;
          const idx = Math.min(fireRamp.length - 1, Math.max(0, Math.floor(heat * (fireRamp.length - 1))));
          grid.chars[y * cols + x] = fireRamp[idx] ?? '*';
        }
      }
      return grid;
    },
  },
  {
    id: 'aurora',
    name: 'Aurora',
    tagline: 'Flowing northern ribbons',
    suggestedInk: '#56d4a8',
    suggestedBg: '#081322',
    render(cols, rows, t) {
      const grid = makeGrid(cols, rows);
      const ramp = ' .,:;+*#%@';
      for (let y = 0; y < rows; y++) {
        const ny = y / Math.max(1, rows);
        for (let x = 0; x < cols; x++) {
          const nx = x / Math.max(1, cols);
          const ribbon1 = Math.exp(-Math.pow((ny - (0.35 + Math.sin(nx * 5 + t * 0.7) * 0.14)) * 7, 2));
          const ribbon2 = Math.exp(-Math.pow((ny - (0.58 + Math.cos(nx * 4 - t * 0.55) * 0.15)) * 6, 2));
          const shimmer = 0.65 + 0.35 * Math.sin(nx * 18 - t * 1.4 + ny * 6);
          const val = Math.min(1, (ribbon1 + ribbon2 * 0.8) * shimmer);
          if (val < 0.12) continue;
          const idx = Math.min(ramp.length - 1, Math.floor(val * (ramp.length - 1)));
          grid.chars[y * cols + x] = ramp[idx] ?? '+';
        }
      }
      return grid;
    },
  },
  {
    id: 'rain',
    name: 'Neon Rain',
    tagline: 'Slanted drizzle & ripples',
    suggestedInk: '#79c0ff',
    suggestedBg: '#0a1220',
    render(cols, rows, t) {
      const grid = makeGrid(cols, rows);
      const dropCount = Math.max(18, Math.floor(cols * 0.9));
      for (let i = 0; i < dropCount; i++) {
        const speed = 10 + hash2d(i, 1) * 14;
        const startX = hash2d(i, 2) * (cols + rows * 0.5);
        const phase = (t * speed + hash2d(i, 3) * rows * 2) % (rows + 4);
        const y = Math.floor(phase);
        const x = Math.floor(startX - y * 0.35);
        if (x >= 0 && x < cols && y >= 0 && y < rows) {
          grid.chars[y * cols + x] = y >= rows - 2 ? 'o' : '/';
          if (y - 1 >= 0 && x + 1 < cols && y < rows - 2) {
            grid.chars[(y - 1) * cols + x + 1] = '.';
          }
        }
      }
      return grid;
    },
  },
  {
    id: 'plasma',
    name: 'Plasma',
    tagline: 'Smooth harmonic interference',
    suggestedInk: '#38bdf8',
    suggestedBg: '#081320',
    render(cols, rows, t) {
      const grid = makeGrid(cols, rows);
      for (let y = 0; y < rows; y++) {
        const ny = (y / Math.max(1, rows)) * 4;
        for (let x = 0; x < cols; x++) {
          const nx = (x / Math.max(1, cols)) * 6;
          const v =
            Math.sin(nx + t) +
            Math.sin(ny + t * 0.7) +
            Math.sin((nx + ny) * 0.7 + t * 0.9) +
            Math.sin(Math.hypot(nx - 3, ny - 2) * 1.4 - t * 1.2);
          const norm = (v + 4) / 8;
          if (norm < 0.25) continue;
          const idx = Math.min(RAMP.length - 1, Math.max(0, Math.floor(norm * (RAMP.length - 1))));
          grid.chars[y * cols + x] = RAMP[idx] ?? '*';
        }
      }
      return grid;
    },
  },
  {
    id: 'life',
    name: 'Game of Life',
    tagline: 'Conway cellular automaton',
    suggestedInk: '#e3b341',
    suggestedBg: '#0c1220',
    render(cols, rows, t, state) {
      const grid = makeGrid(cols, rows);
      const size = cols * rows;
      let board = state.board as Uint8Array | undefined;
      let next = state.next as Uint8Array | undefined;
      if (!board || board.length !== size) {
        board = new Uint8Array(size);
        next = new Uint8Array(size);
        for (let i = 0; i < size; i++) {
          board[i] = hash2d(i % cols, Math.floor(i / cols)) > 0.76 ? 1 : 0;
        }
        state.board = board;
        state.next = next;
        state.gen = 0;
      }

      const targetGen = Math.floor(t * 7);
      if (targetGen !== (state.gen as number)) {
        state.gen = targetGen;
        let alive = 0;
        const buf = next!;
        for (let y = 0; y < rows; y++) {
          for (let x = 0; x < cols; x++) {
            let n = 0;
            for (let dy = -1; dy <= 1; dy++) {
              for (let dx = -1; dx <= 1; dx++) {
                if (dx === 0 && dy === 0) continue;
                const wx = (x + dx + cols) % cols;
                const wy = (y + dy + rows) % rows;
                n += board[wy * cols + wx] ?? 0;
              }
            }
            const idx = y * cols + x;
            const cur = board[idx] ?? 0;
            const val = cur ? (n === 2 || n === 3 ? 1 : 0) : n === 3 ? 1 : 0;
            buf[idx] = val;
            alive += val;
          }
        }
        board.set(buf);
        if (alive < size * 0.03 || targetGen % 140 === 0) {
          for (let i = 0; i < size; i++) {
            if (hash2d(i + targetGen, 13) > 0.82) board[i] = 1;
          }
        }
      }

      for (let i = 0; i < size; i++) {
        grid.chars[i] = board[i] ? '#' : ' ';
      }
      return grid;
    },
  },
];

export function findPreset(id: string): AsciiPreset | undefined {
  return ASCII_PRESETS.find(p => p.id === id);
}

/** Returns true when a `#rrggbb` hex color has high relative luminance (light background). */
export function isLightHex(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return false;
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luminance > 0.55;
}

export function isPresetId(id: string): id is AsciiPresetId {
  return id === 'off' || ASCII_PRESETS.some(p => p.id === id);
}

export interface ResolvedAsciiAppearance {
  inkColor: string;
  bgColor: string | null;
  useOriginalColors: boolean;
  workspaceStyle: CSSProperties | undefined;
}

export function getPresetSuggestedColors(
  preset: AsciiPreset,
  themeId: ThemeId = DEFAULT_THEME
): { ink: string; bg: string } {
  if (themeId === DEFAULT_THEME) {
    return { ink: preset.suggestedInk, bg: preset.suggestedBg };
  }
  const theme = getTheme(themeId);
  return {
    ink: theme.ascii.presetInks?.[preset.id] ?? theme.tokens.dark.accent,
    bg: theme.tokens.dark.bg,
  };
}

/** Computes effective ASCII ink color, adapted/custom background, and contrast-safe CSS variables. */
export function resolveAsciiAppearance(
  settings: AsciiSettings,
  importedItems: ImportedAsciiItem[],
  themeId: ThemeId = DEFAULT_THEME
): ResolvedAsciiAppearance {
  const theme = getTheme(themeId);
  const activeImported = importedItems.find(i => i.id === settings.activeId);
  const activePreset = activeImported ? undefined : findPreset(settings.activeId);
  const presetColors = activePreset ? getPresetSuggestedColors(activePreset, themeId) : null;

  const suggestedInk = normalizeAccentInk(
    activeImported?.suggestedInk ?? presetColors?.ink ?? theme.tokens.dark.accent
  );
  const rawSuggestedBg = activeImported?.suggestedBg ?? presetColors?.bg ?? null;
  const suggestedBg = rawSuggestedBg ? normalizeAccentBg(rawSuggestedBg) : null;

  const useOriginalColors =
    settings.colorMode === 'original' && Boolean(activeImported?.frameColors?.length);
  const inkColor = settings.colorMode === 'custom' ? settings.customInk : suggestedInk;

  const bgColor =
    settings.bgMode === 'custom'
      ? settings.customBg
      : settings.bgMode === 'adapt'
        ? suggestedBg
        : null;

  let workspaceStyle: CSSProperties | undefined;
  if (bgColor) {
    const light = isLightHex(bgColor);
    const palette = theme.tokens[light ? 'light' : 'dark'];
    workspaceStyle = {
      backgroundColor: bgColor,
      '--bg': bgColor,
      '--panel': palette.panel,
      '--surface': `color-mix(in srgb, ${palette.surface} 88%, transparent)`,
      '--surface-hover': `color-mix(in srgb, ${palette.fg} 7%, transparent)`,
      '--border': `color-mix(in srgb, ${palette.fg} 14%, transparent)`,
      '--border-strong': `color-mix(in srgb, ${palette.fg} 28%, transparent)`,
      '--fg': palette.fg,
      '--muted': palette.muted,
      '--subtle': palette.subtle,
      '--accent': palette.accent,
      '--accent-hover': palette['accent-hover'],
      '--accent-fg': palette['accent-fg'],
      '--accent-strong': palette['accent-strong'],
      '--success': palette.success,
      '--warning': palette.warning,
      '--danger': palette.danger,
      '--danger-fg': palette['danger-fg'],
      '--focus': palette.focus,
    } as CSSProperties;
  }

  return { inkColor, bgColor, useOriginalColors, workspaceStyle };
}
