import { describe, expect, it } from 'vitest';
import {
  ASCII_PRESETS,
  getPresetSuggestedColors,
  isLightHex,
  resolveAsciiAppearance,
} from './asciiGallery';
import { DEFAULT_ASCII_SETTINGS } from './asciiStorage';
import type { ImportedAsciiItem } from '../types/ascii';

describe('asciiGallery', () => {
  it('renders non-empty grids for every built-in preset', () => {
    for (const preset of ASCII_PRESETS) {
      const state: Record<string, unknown> = {};
      const grid = preset.render(40, 20, 1.2, state);
      expect(grid.chars.length).toBe(800);
      expect(grid.chars.some(ch => ch !== ' ')).toBe(true);
    }
  });

  it('resolves adapted background, custom colors, and contrast overrides', () => {
    const imported: ImportedAsciiItem = {
      id: 'import:demo',
      name: 'Demo',
      sourceType: 'gif',
      cols: 10,
      rows: 5,
      fps: 10,
      frames: ['*'.repeat(50)],
      frameColors: ['ff00aa'.repeat(50)],
      suggestedInk: '#ff00aa',
      suggestedBg: '#f5f0e6',
      createdAt: 1,
    };

    const adapted = resolveAsciiAppearance(
      {
        ...DEFAULT_ASCII_SETTINGS,
        activeId: 'import:demo',
        colorMode: 'original',
        bgMode: 'adapt',
      },
      [imported]
    );
    expect(adapted.useOriginalColors).toBe(true);
    expect(adapted.bgColor).toBe('#f5f0e6');
    expect(isLightHex('#f5f0e6')).toBe(true);
    expect((adapted.workspaceStyle as Record<string, string>)['--fg']).toBe('#0f1b2d');
    expect((adapted.workspaceStyle as Record<string, string>)['--accent-strong']).toBe('#7a5b00');

    const custom = resolveAsciiAppearance(
      {
        ...DEFAULT_ASCII_SETTINGS,
        activeId: 'donut',
        colorMode: 'custom',
        customInk: '#00ff88',
        bgMode: 'custom',
        customBg: '#081018',
      },
      []
    );
    expect(custom.useOriginalColors).toBe(false);
    expect(custom.inkColor).toBe('#00ff88');
    expect(custom.bgColor).toBe('#081018');
    expect((custom.workspaceStyle as Record<string, string>)['--fg']).toBe('#e8eff8');
    expect((custom.workspaceStyle as Record<string, string>)['--accent-strong']).toBe('#f5d547');
  });

  it('migrates legacy accent ink suggestions on saved imports', () => {
    const imported: ImportedAsciiItem = {
      id: 'import:legacy',
      name: 'Legacy',
      sourceType: 'gif',
      cols: 2,
      rows: 1,
      fps: 1,
      frames: ['**'],
      suggestedInk: '#9db8f5',
      suggestedBg: '#0f0f11',
      createdAt: 1,
    };
    const resolved = resolveAsciiAppearance(
      { ...DEFAULT_ASCII_SETTINGS, activeId: 'import:legacy', bgMode: 'adapt' },
      [imported]
    );
    expect(resolved.inkColor).toBe('#f5d547');
    expect(resolved.bgColor).toBe('#0b1320');
  });

  it('uses the active theme for ASCII presets, swatches, and workspace tokens', () => {
    const starfield = ASCII_PRESETS.find(p => p.id === 'starfield')!;
    const matrix = ASCII_PRESETS.find(p => p.id === 'matrix')!;
    expect(getPresetSuggestedColors(starfield, 'blueprint').ink).toBe('#f5d547');
    expect(getPresetSuggestedColors(starfield, 'dune')).toEqual({
      ink: '#e89b4a',
      bg: '#1a130d',
    });
    expect(getPresetSuggestedColors(matrix, 'graphite').ink).toBe('#4ecb71');

    const dune = resolveAsciiAppearance(
      { ...DEFAULT_ASCII_SETTINGS, activeId: 'starfield', bgMode: 'adapt' },
      [],
      'dune'
    );
    expect(dune.inkColor).toBe('#e89b4a');
    expect(dune.bgColor).toBe('#1a130d');
    expect((dune.workspaceStyle as Record<string, string>)['--fg']).toBe('#f5ede1');
    expect((dune.workspaceStyle as Record<string, string>)['--accent-strong']).toBe('#f0b36a');

    const graphite = resolveAsciiAppearance(
      { ...DEFAULT_ASCII_SETTINGS, activeId: 'starfield', bgMode: 'custom', customBg: '#f2f4f5' },
      [],
      'graphite'
    );
    expect((graphite.workspaceStyle as Record<string, string>)['--fg']).toBe('#11181b');
    expect((graphite.workspaceStyle as Record<string, string>)['--accent-strong']).toBe('#0b6b62');
  });
});
