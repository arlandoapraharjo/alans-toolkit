export const THEME_IDS = ['blueprint', 'dune', 'graphite'] as const;
export type ThemeId = (typeof THEME_IDS)[number];
export type ThemeTone = 'light' | 'dark';

export const DEFAULT_THEME: ThemeId = 'blueprint';
const THEME_STORAGE_KEY = 'oc.themePreset';

export interface ThemeTokens {
  bg: string;
  panel: string;
  surface: string;
  'surface-hover': string;
  border: string;
  'border-strong': string;
  fg: string;
  muted: string;
  subtle: string;
  accent: string;
  'accent-hover': string;
  'accent-fg': string;
  'accent-strong': string;
  success: string;
  warning: string;
  danger: string;
  'danger-fg': string;
  focus: string;
}

export interface ThemePreset {
  id: ThemeId;
  name: string;
  tagline: string;
  tokens: Record<ThemeTone, ThemeTokens>;
  brand: { ring: string; check: string };
  ascii: {
    inks: readonly string[];
    bgs: readonly string[];
    /** Non-default palette for built-in ASCII preset ids. */
    presetInks?: Readonly<Record<string, string>>;
  };
  confetti: readonly string[];
}

const BLUEPRINT_LIGHT: ThemeTokens = {
  bg: '#edf2f9',
  panel: '#e3eaf4',
  surface: '#f8fbff',
  'surface-hover': '#dce5f2',
  border: '#c0cee0',
  'border-strong': '#71839c',
  fg: '#0f1b2d',
  muted: '#41546d',
  subtle: '#526580',
  accent: '#facc15',
  'accent-hover': '#eab308',
  'accent-fg': '#0f1b2d',
  'accent-strong': '#7a5b00',
  success: '#126b34',
  warning: '#a84700',
  danger: '#b4232b',
  'danger-fg': '#ffffff',
  focus: '#7a5b00',
};

const BLUEPRINT_DARK: ThemeTokens = {
  bg: '#0b1320',
  panel: '#070d17',
  surface: '#111c2d',
  'surface-hover': '#172538',
  border: '#22344b',
  'border-strong': '#4a6484',
  fg: '#e8eff8',
  muted: '#a5b6cc',
  subtle: '#8b9eb8',
  accent: '#f5d547',
  'accent-hover': '#ffe680',
  'accent-fg': '#131a24',
  'accent-strong': '#f5d547',
  success: '#3fb950',
  warning: '#fb923c',
  danger: '#ff6b6b',
  'danger-fg': '#1a1112',
  focus: '#f5d547',
};

const DUNE_LIGHT: ThemeTokens = {
  bg: '#f7f1e6',
  panel: '#efe5d3',
  surface: '#fffaf1',
  'surface-hover': '#e9dcc6',
  border: '#d8c6aa',
  'border-strong': '#8a7354',
  fg: '#2a1f12',
  muted: '#5c4a35',
  subtle: '#6e5a43',
  accent: '#e07a2f',
  'accent-hover': '#c9651c',
  'accent-fg': '#231409',
  'accent-strong': '#9a4a00',
  success: '#276b2f',
  warning: '#8a4500',
  danger: '#b3261e',
  'danger-fg': '#ffffff',
  focus: '#9a4a00',
};

const DUNE_DARK: ThemeTokens = {
  bg: '#1a130d',
  panel: '#120d09',
  surface: '#261c13',
  'surface-hover': '#332619',
  border: '#42311f',
  'border-strong': '#8a6a48',
  fg: '#f5ede1',
  muted: '#ccb8a0',
  subtle: '#b39d83',
  accent: '#e89b4a',
  'accent-hover': '#f5b06a',
  'accent-fg': '#20150b',
  'accent-strong': '#f0b36a',
  success: '#56c271',
  warning: '#f5a623',
  danger: '#ff7a6e',
  'danger-fg': '#23100e',
  focus: '#f0b36a',
};

const GRAPHITE_LIGHT: ThemeTokens = {
  bg: '#f2f4f5',
  panel: '#e8ecee',
  surface: '#fbfcfc',
  'surface-hover': '#dfe5e8',
  border: '#c5ced2',
  'border-strong': '#66777e',
  fg: '#11181b',
  muted: '#425157',
  subtle: '#55666d',
  accent: '#2bb3a3',
  'accent-hover': '#1f9a8b',
  'accent-fg': '#06211d',
  'accent-strong': '#0b6b62',
  success: '#1a6b3c',
  warning: '#8a5300',
  danger: '#b3262e',
  'danger-fg': '#ffffff',
  focus: '#0b6b62',
};

const GRAPHITE_DARK: ThemeTokens = {
  bg: '#101315',
  panel: '#0a0c0e',
  surface: '#181d20',
  'surface-hover': '#21282c',
  border: '#2c353a',
  'border-strong': '#657780',
  fg: '#e9eef0',
  muted: '#a9b6bc',
  subtle: '#8f9da4',
  accent: '#2dd4bf',
  'accent-hover': '#5eead4',
  'accent-fg': '#06211d',
  'accent-strong': '#2dd4bf',
  success: '#4ecb71',
  warning: '#f0a13a',
  danger: '#ff6b6b',
  'danger-fg': '#1a1112',
  focus: '#2dd4bf',
};

export const THEMES: readonly ThemePreset[] = [
  {
    id: 'blueprint',
    name: 'Blueprint',
    tagline: 'Blue neutrals, yellow ink',
    tokens: { light: BLUEPRINT_LIGHT, dark: BLUEPRINT_DARK },
    brand: { ring: '#3b82f6', check: '#f5d547' },
    ascii: {
      inks: ['#f5d547', '#60a5fa', '#3fb950', '#fb923c', '#e8eff8'],
      bgs: ['#0b1320', '#081320', '#12233d', '#1e3a5f', '#edf2f9'],
    },
    confetti: ['#f5d547', '#60a5fa', '#3b82f6', '#3fb950', '#ff6b6b', '#fb923c', '#93c5fd'],
  },
  {
    id: 'dune',
    name: 'Dune',
    tagline: 'Warm sand, burnt orange',
    tokens: { light: DUNE_LIGHT, dark: DUNE_DARK },
    brand: { ring: '#8a6a48', check: '#e89b4a' },
    ascii: {
      inks: ['#e89b4a', '#f5b06a', '#56c271', '#f5a623', '#f5ede1'],
      bgs: ['#1a130d', '#21160c', '#332619', '#42311f', '#f7f1e6'],
      presetInks: {
        starfield: '#e89b4a',
        donut: '#e6b85c',
        matrix: '#56c271',
        waves: '#d9a05b',
        campfire: '#f5a623',
        aurora: '#c9a66b',
        rain: '#e5c07b',
        plasma: '#f08a4b',
        life: '#d4a373',
      },
    },
    confetti: ['#e89b4a', '#e6b85c', '#d9772f', '#56c271', '#ff7a6e', '#f5a623', '#f5ede1'],
  },
  {
    id: 'graphite',
    name: 'Graphite',
    tagline: 'Neutral grey, teal ink',
    tokens: { light: GRAPHITE_LIGHT, dark: GRAPHITE_DARK },
    brand: { ring: '#657780', check: '#2dd4bf' },
    ascii: {
      inks: ['#2dd4bf', '#5eead4', '#4ecb71', '#f0a13a', '#e9eef0'],
      bgs: ['#101315', '#181d20', '#21282c', '#2c353a', '#f2f4f5'],
      presetInks: {
        starfield: '#2dd4bf',
        donut: '#5eead4',
        matrix: '#4ecb71',
        waves: '#8fd6cf',
        campfire: '#f0a13a',
        aurora: '#99d6d0',
        rain: '#b0c4c2',
        plasma: '#67b8ae',
        life: '#a9b6bc',
      },
    },
    confetti: ['#2dd4bf', '#5eead4', '#4ecb71', '#ff6b6b', '#f0a13a', '#8fd6cf', '#a9b6bc'],
  },
];

export function isThemeId(value: unknown): value is ThemeId {
  return typeof value === 'string' && (THEME_IDS as readonly string[]).includes(value);
}

export function getTheme(id: ThemeId = DEFAULT_THEME): ThemePreset {
  return THEMES.find(theme => theme.id === id) ?? THEMES[0]!;
}

export function readThemePreset(): ThemeId {
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY);
    if (isThemeId(raw)) return raw;
  } catch {
    /* ignore storage errors */
  }
  return DEFAULT_THEME;
}

export function saveThemePreset(next: ThemeId): void {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, next);
  } catch {
    /* storage may be unavailable in private mode */
  }
}

export function themeFaviconHref(themeId: ThemeId = DEFAULT_THEME): string {
  const { ring, check } = getTheme(themeId).brand;
  const strokeRing = encodeURIComponent(ring);
  const strokeCheck = encodeURIComponent(check);
  return `data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'><circle cx='12' cy='12' r='10' stroke='${strokeRing}'/><path d='m8 12 3 3 5-6' stroke='${strokeCheck}'/></svg>`;
}
