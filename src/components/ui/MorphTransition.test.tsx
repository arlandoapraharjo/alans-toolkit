import { afterEach, describe, expect, it, vi } from 'vitest';
import { navigateWithMorph, shouldInterceptLinkClick } from './MorphTransition';

type DocWithVT = { startViewTransition?: unknown };

afterEach(() => {
  vi.unstubAllGlobals();
  delete (document as unknown as DocWithVT).startViewTransition;
  document.getElementById('oc-route-push-transition')?.remove();
});

describe('MorphTransition horizontal push', () => {
  it('intercepts only plain primary-button link clicks', () => {
    const base = {
      button: 0,
      metaKey: false,
      ctrlKey: false,
      shiftKey: false,
      altKey: false,
      defaultPrevented: false,
    };
    expect(shouldInterceptLinkClick(base)).toBe(true);
    expect(shouldInterceptLinkClick({ ...base, button: 1 })).toBe(false);
    expect(shouldInterceptLinkClick({ ...base, metaKey: true })).toBe(false);
    expect(shouldInterceptLinkClick({ ...base, ctrlKey: true })).toBe(false);
    expect(shouldInterceptLinkClick({ ...base, defaultPrevented: true })).toBe(false);
  });

  it('falls back to instant navigation when View Transitions are unavailable or reduced motion is on', () => {
    const navigate = vi.fn();
    navigateWithMorph('/tasks', navigate);
    expect(navigate).toHaveBeenCalledWith('/tasks');

    navigate.mockClear();
    vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: true })));
    (document as unknown as DocWithVT).startViewTransition = vi.fn();
    navigateWithMorph('/tasks', navigate);
    expect(navigate).toHaveBeenCalledWith('/tasks');
  });

  it('injects forward push-left and reverse push-right keyframes and cleans them up', async () => {
    vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: false })));
    const navigate = vi.fn();
    let resolveFinished!: () => void;
    const finished = new Promise<void>(resolve => {
      resolveFinished = resolve;
    });
    const startViewTransition = vi.fn((cb: () => void | Promise<void>) => {
      void cb();
      return { ready: Promise.resolve(), finished };
    });
    (document as unknown as DocWithVT).startViewTransition = startViewTransition;

    navigateWithMorph('/tasks', navigate, { direction: 'forward' });
    const fwdStyle = document.getElementById('oc-route-push-transition');
    expect(fwdStyle?.textContent).toContain('oc-push-new-fwd');
    expect(navigate).toHaveBeenCalledWith('/tasks');

    resolveFinished();
    await finished;
    await Promise.resolve();
    expect(document.getElementById('oc-route-push-transition')).toBeNull();

    const finished2 = Promise.resolve();
    (document as unknown as DocWithVT).startViewTransition = vi.fn(
      (cb: () => void | Promise<void>) => {
        void cb();
        return { ready: Promise.resolve(), finished: finished2 };
      }
    );
    navigateWithMorph('/tools', navigate, { direction: 'back' });
    expect(document.getElementById('oc-route-push-transition')?.textContent).toContain(
      'oc-push-new-back'
    );
    await finished2;
    await Promise.resolve();
    expect(document.getElementById('oc-route-push-transition')).toBeNull();
  });
});
