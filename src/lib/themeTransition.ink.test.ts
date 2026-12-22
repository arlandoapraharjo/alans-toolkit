import { afterEach, describe, expect, it, vi } from 'vitest';
import { runThemeTransition } from './themeTransition';

afterEach(() => {
  Reflect.deleteProperty(document, 'startViewTransition');
  document.getElementById('oc-theme-ink-reveal')?.remove();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('runThemeTransition ink spill', () => {
  it('injects ragged ink keyframes with finite paths when clip-path path() is supported', () => {
    const apply = vi.fn();
    const startVT = vi.fn((cb: () => void) => {
      cb();
      return { ready: Promise.resolve(), finished: Promise.resolve() };
    });
    Object.defineProperty(document, 'startViewTransition', {
      configurable: true,
      value: startVT,
    });
    vi.stubGlobal('CSS', { supports: vi.fn(() => true) });

    runThemeTransition({ x: 40, y: 60 }, apply);

    const style = document.getElementById('oc-theme-ink-reveal');
    expect(style).not.toBeNull();
    const css = style?.textContent ?? '';
    expect(css).toContain('@keyframes theme-ink-reveal');
    expect(css).toContain('::view-transition-new(root)');
    expect(css).toContain('clip-path: path("M');
    expect(css).not.toMatch(/NaN|Infinity/);
    // 11 progress stops for a snappy 280ms spill.
    expect(css.match(/clip-path: path\(/g)?.length).toBe(11);
    expect(apply).toHaveBeenCalledTimes(1);
  });
});
