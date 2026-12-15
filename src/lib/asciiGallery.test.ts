import { describe, expect, it } from 'vitest';
import { ASCII_PRESETS, isLightHex, resolveAsciiAppearance } from './asciiGallery';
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
    expect((adapted.workspaceStyle as Record<string, string>)['--fg']).toBe('#191919');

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
    expect((custom.workspaceStyle as Record<string, string>)['--fg']).toBe('#ececef');
  });
});
