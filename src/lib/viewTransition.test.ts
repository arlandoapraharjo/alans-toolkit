import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ViewDirection } from './nav';

let runViewTransition: (direction: ViewDirection, apply: () => void) => void;

afterEach(() => {
  Reflect.deleteProperty(document, 'startViewTransition');
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.resetModules();
});

describe('runViewTransition', () => {
  it('falls back to applying immediately when startViewTransition is unavailable', async () => {
    ({ runViewTransition } = await import('./viewTransition'));
    const apply = vi.fn();
    runViewTransition('forward', apply);
    expect(apply).toHaveBeenCalledTimes(1);
  });

  it('passes the navigation direction as a view transition type', async () => {
    ({ runViewTransition } = await import('./viewTransition'));
    const apply = vi.fn();
    const startVT = vi.fn((options: { update: () => void; types: string[] }) => {
      options.update();
      return { ready: Promise.resolve(), finished: Promise.resolve() };
    });
    Object.defineProperty(document, 'startViewTransition', {
      configurable: true,
      value: startVT,
    });

    runViewTransition('back', apply);

    expect(startVT).toHaveBeenCalledTimes(1);
    expect(startVT.mock.calls[0]?.[0].types).toEqual(['back']);
    expect(apply).toHaveBeenCalledTimes(1);
    await Promise.resolve();
  });

  it('applies immediately when reduced motion is requested', async () => {
    ({ runViewTransition } = await import('./viewTransition'));
    const apply = vi.fn();
    const startVT = vi.fn();
    Object.defineProperty(document, 'startViewTransition', {
      configurable: true,
      value: startVT,
    });
    vi.stubGlobal('window', {
      ...window,
      matchMedia: vi.fn(() => ({ matches: true })),
    });

    runViewTransition('forward', apply);

    expect(startVT).not.toHaveBeenCalled();
    expect(apply).toHaveBeenCalledTimes(1);
  });
});
