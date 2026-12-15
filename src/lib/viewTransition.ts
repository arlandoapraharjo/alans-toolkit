import { flushSync } from 'react-dom';
import type { ViewDirection } from './nav';

interface ViewTransitionLike {
  ready?: Promise<void>;
  finished?: Promise<void>;
}

type StartViewTransition = (options: {
  update: () => void;
  types: string[];
}) => ViewTransitionLike;

let inFlight = false;

/**
 * Slides the workspace content in the navigation direction using a typed View Transition.
 * Falls back to an instant update when unsupported, reduced motion is on, or one is already running.
 */
export function runViewTransition(direction: ViewDirection, apply: () => void): void {
  const reducedMotion =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const doc =
    typeof document !== 'undefined'
      ? (document as Document & {
          startViewTransition?: StartViewTransition;
          activeViewTransition?: unknown;
        })
      : null;

  if (!doc?.startViewTransition || reducedMotion || inFlight || doc.activeViewTransition) {
    apply();
    return;
  }

  inFlight = true;
  try {
    const transition = doc.startViewTransition.call(doc, {
      update: () => flushSync(apply),
      types: [direction],
    });
    transition?.ready?.catch(() => {});
    if (transition?.finished) {
      const release = () => {
        inFlight = false;
      };
      transition.finished.then(release, release);
    } else {
      inFlight = false;
    }
  } catch {
    inFlight = false;
    apply();
  }
}
