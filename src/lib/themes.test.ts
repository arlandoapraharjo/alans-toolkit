import { afterEach, describe, expect, it } from 'vitest';
import {
  DEFAULT_THEME,
  THEMES,
  getTheme,
  readThemePreset,
  saveThemePreset,
  themeFaviconHref,
  type ThemeId,
} from './themes';

describe('themes', () => {
  afterEach(() => localStorage.clear());

  it('defaults to Blueprint and validates stored presets', () => {
    expect(DEFAULT_THEME).toBe('blueprint');
    expect(readThemePreset()).toBe('blueprint');

    localStorage.setItem('oc.themePreset', 'graphite');
    expect(readThemePreset()).toBe('graphite');

    localStorage.setItem('oc.themePreset', 'not-a-theme');
    expect(readThemePreset()).toBe('blueprint');

    saveThemePreset('dune');
    expect(readThemePreset()).toBe('dune');
    expect(getTheme('unknown' as ThemeId).id).toBe('blueprint');
  });

  it('ships three presets with unique ids, both tones, and themed icons/effects', () => {
    expect(THEMES.map(theme => theme.id)).toEqual(['blueprint', 'dune', 'graphite']);
    for (const theme of THEMES) {
      expect(theme.tokens.light.bg).not.toBe(theme.tokens.dark.bg);
      expect(theme.confetti.length).toBeGreaterThan(0);
      expect(theme.ascii.inks.length).toBeGreaterThan(0);
      expect(themeFaviconHref(theme.id)).toContain(encodeURIComponent(theme.brand.ring));
      expect(themeFaviconHref(theme.id)).toContain(encodeURIComponent(theme.brand.check));
    }
  });
});
