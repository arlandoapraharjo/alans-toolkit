import type { MouseEvent } from 'react';
import { flushSync } from 'react-dom';

export interface TransitionOrigin {
  x: number;
  y: number;
}

/** Resolves viewport coordinates from a pointer click, keyboard-activated element, or screen center. */
export function getTransitionOrigin(e?: MouseEvent<HTMLElement>): TransitionOrigin {
  if (typeof window === 'undefined') return { x: 0, y: 0 };
  if (e) {
    if (e.clientX !== 0 || e.clientY !== 0) {
      return { x: e.clientX, y: e.clientY };
    }
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width > 0 || rect.height > 0) {
      return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    }
  }
  return { x: window.innerWidth / 2, y: window.innerHeight / 2 };
}

/** Runs a theme change inside a GPU-composited radial View Transition when supported. */
export function runThemeTransition(
  origin: TransitionOrigin | undefined,
  apply: () => void
): void {
  const reducedMotion =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const startVT =
    typeof document !== 'undefined'
      ? (
          document as Document & {
            startViewTransition?: (cb: () => void) => { ready?: Promise<void> };
          }
        ).startViewTransition
      : undefined;

  if (!startVT || reducedMotion) {
    apply();
    return;
  }

  const { x, y } = origin ?? getTransitionOrigin();
  const r = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y)
  );
  const root = document.documentElement.style;
  root.setProperty('--vt-x', `${x}px`);
  root.setProperty('--vt-y', `${y}px`);
  root.setProperty('--vt-r', `${r}px`);

  try {
    const transition = startVT.call(document, () => {
      flushSync(apply);
    });
    transition?.ready?.catch(() => {});
  } catch {
    apply();
  }
}
