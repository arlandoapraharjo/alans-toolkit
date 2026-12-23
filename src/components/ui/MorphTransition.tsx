import type { MouseEvent } from 'react';
import type { NavigateFunction } from 'react-router';
import { flushSync } from 'react-dom';
import type { ArtPreset } from './glass-folder-cards';

export type MorphDirection = 'forward' | 'back';

export interface MorphOptions {
  /** Kept for caller compatibility. */
  art?: ArtPreset | 'theme';
  /** Push direction: `forward` pushes left (enter app), `back` pushes right (return Home). */
  direction?: MorphDirection;
}

const PUSH_STYLE_ID = 'oc-route-push-transition';
const PUSH_DURATION_MS = 280;
let inFlight = false;

/** True only for plain primary-button clicks that should stay inside the SPA transition. */
export function shouldInterceptLinkClick(
  event: Pick<MouseEvent, 'button' | 'metaKey' | 'ctrlKey' | 'shiftKey' | 'altKey' | 'defaultPrevented'>
): boolean {
  return (
    !event.defaultPrevented &&
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey
  );
}

function pushCss(direction: MorphDirection): string {
  const ease = 'cubic-bezier(0.22, 1, 0.36, 1)';
  if (direction === 'back') {
    return (
      `@keyframes oc-push-old-back { to { opacity: 0; transform: translateX(6%); } }` +
      `@keyframes oc-push-new-back { from { opacity: 0; transform: translateX(-8%); } }` +
      `::view-transition-old(root) { animation: oc-push-old-back ${PUSH_DURATION_MS}ms ${ease} both; }` +
      `::view-transition-new(root) { animation: oc-push-new-back ${PUSH_DURATION_MS}ms ${ease} both; }`
    );
  }
  return (
    `@keyframes oc-push-old-fwd { to { opacity: 0; transform: translateX(-6%); } }` +
    `@keyframes oc-push-new-fwd { from { opacity: 0; transform: translateX(8%); } }` +
    `::view-transition-old(root) { animation: oc-push-old-fwd ${PUSH_DURATION_MS}ms ${ease} both; }` +
    `::view-transition-new(root) { animation: oc-push-new-fwd ${PUSH_DURATION_MS}ms ${ease} both; }`
  );
}

/**
 * Navigates with a snappy horizontal push View Transition (280ms).
 * Falls back to instant navigation when unsupported or reduced motion is enabled.
 */
export function navigateWithMorph(
  to: string,
  navigate: NavigateFunction,
  options?: MorphOptions
): void {
  const current = typeof window !== 'undefined' ? window.location.pathname : '/';
  const target = to.split(/[?#]/)[0] || '/';
  if (target === current) return;

  const reduced =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const doc =
    typeof document !== 'undefined'
      ? (document as Document & {
          startViewTransition?: (cb: () => void | Promise<void>) => {
            ready?: Promise<void>;
            finished?: Promise<void>;
          };
          activeViewTransition?: unknown;
        })
      : null;
  const startVT = doc?.startViewTransition;

  if (!doc || !startVT || reduced || inFlight || doc.activeViewTransition) {
    void navigate(to);
    return;
  }

  inFlight = true;
  const direction: MorphDirection = options?.direction ?? (target === '/' ? 'back' : 'forward');

  document.getElementById(PUSH_STYLE_ID)?.remove();
  const style = document.createElement('style');
  style.id = PUSH_STYLE_ID;
  style.textContent = pushCss(direction);
  document.head.appendChild(style);

  const cleanup = () => {
    style.remove();
    inFlight = false;
  };

  try {
    const transition = startVT.call(doc, async () => {
      await navigate(to);
      flushSync(() => {});
    });
    transition?.ready?.catch(() => {});
    if (transition?.finished) {
      transition.finished.then(cleanup, cleanup);
    } else {
      window.setTimeout(cleanup, PUSH_DURATION_MS + 60);
    }
  } catch {
    cleanup();
    void navigate(to);
  }
}

/** No-op host kept so `main.tsx` mounts cleanly without an overlay DOM node. */
export function MorphTransitionHost() {
  return null;
}
