import { afterEach, describe, expect, it, vi } from 'vitest';
import { runThemeTransition } from './themeTransition';

afterEach(() => {
  Reflect.deleteProperty(document, 'startViewTransition');
  vi.restoreAllMocks();
});

describe('runThemeTransition', () => {
  it('falls back to applying immediately when startViewTransition is unavailable', () => {
    const apply = vi.fn();
    runThemeTransition({ x: 100, y: 200 }, apply);
    expect(apply).toHaveBeenCalledTimes(1);
  });

  it('sets --vt-x, --vt-y, --vt-r and invokes startViewTransition when supported', () => {
    const apply = vi.fn();
    const startVT = vi.fn((cb: () => void) => {
      cb();
      return { ready: Promise.resolve() };
    });
    Object.defineProperty(document, 'startViewTransition', {
      configurable: true,
      value: startVT,
    });

    runThemeTransition({ x: 40, y: 60 }, apply);

    expect(startVT).toHaveBeenCalledTimes(1);
    expect(apply).toHaveBeenCalledTimes(1);
    expect(document.documentElement.style.getPropertyValue('--vt-x')).toBe('40px');
    expect(document.documentElement.style.getPropertyValue('--vt-y')).toBe('60px');
    expect(document.documentElement.style.getPropertyValue('--vt-r')).toMatch(/px$/);
  });
});
