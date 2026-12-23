import type { KeyboardEvent, MouseEvent } from 'react';
import { flushSync } from 'react-dom';

export interface TransitionOrigin {
  x: number;
  y: number;
}

const INK_STYLE_ID = 'oc-theme-ink-reveal';
// Keep the path light and short so theme toggles stay snappy on low-power devices.
const INK_POINTS = 36;
const INK_DURATION_MS = 280;
const INK_FRAMES = 10;

// Localized bumps that read as hairline tendrils reaching ahead of the ink front.
const TENDRILS: ReadonlyArray<[angle: number, amp: number, width: number]> = [
  [0.42, 0.12, 0.05],
  [2.68, 0.09, 0.045],
  [4.91, 0.11, 0.055],
];

// Satellite droplets carried ahead of the ragged edge: [angle, distance factor, size px]
const DROPLETS: ReadonlyArray<[angle: number, distance: number, size: number]> = [
  [0.15, 1.14, 8],
  [1.52, 1.16, 10],
  [2.94, 1.13, 7],
  [4.28, 1.15, 9],
  [5.48, 1.18, 6],
];

const TAU = Math.PI * 2;
let inFlight = false;

/** Resolves viewport coordinates from a pointer click, keyboard-activated element, or screen center. */
export function getTransitionOrigin(
  e?: MouseEvent<HTMLElement> | KeyboardEvent<HTMLElement>
): TransitionOrigin {
  if (typeof window === 'undefined') return { x: 0, y: 0 };
  if (e) {
    if ('clientX' in e && (e.clientX !== 0 || e.clientY !== 0)) {
      return { x: e.clientX, y: e.clientY };
    }
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width > 0 || rect.height > 0) {
      return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    }
  }
  return { x: window.innerWidth / 2, y: window.innerHeight / 2 };
}

/** Ragged radial factor: low-frequency lobes plus fractal octaves and tendril spikes. */
function edgeFactor(angle: number): number {
  let f =
    1 +
    0.085 * Math.sin(3 * angle + 1.1) +
    0.05 * Math.sin(5 * angle + 2.3) +
    0.03 * Math.sin(11 * angle + 0.7) +
    0.018 * Math.sin(23 * angle + 1.9) +
    0.01 * Math.sin(41 * angle + 0.2);
  for (const [ta, amp, w] of TENDRILS) {
    const d = Math.atan2(Math.sin(angle - ta), Math.cos(angle - ta));
    f += amp * Math.exp(-(d * d) / (w * w));
  }
  return f;
}

/** Builds one clip-path() polygon for a given progress: ragged ink blob + droplet satellites. */
function inkPath(x: number, y: number, progress: number, radius: number): string {
  const p = Math.max(0.001, Math.min(1, progress));
  const base = radius * 1.32 * p;
  let d = '';
  for (let i = 0; i < INK_POINTS; i++) {
    const a = (i / INK_POINTS) * TAU;
    const rad = Math.max(0, base * edgeFactor(a));
    const px = (x + Math.cos(a) * rad).toFixed(1);
    const py = (y + Math.sin(a) * rad).toFixed(1);
    d += `${i === 0 ? 'M' : 'L'}${px} ${py}`;
  }
  d += 'Z';

  const dropletScale = Math.sin(Math.PI * p);
  for (const [angle, dist, size] of DROPLETS) {
    const cx = x + Math.cos(angle) * base * dist;
    const cy = y + Math.sin(angle) * base * dist;
    const r = Math.max(0.1, size * (0.25 + 0.75 * dropletScale));
    // 8-point circle keeps command structure constant so browser path() interpolation works.
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      const px = (cx + Math.cos(a) * r).toFixed(1);
      const py = (cy + Math.sin(a) * r).toFixed(1);
      d += `${i === 0 ? 'M' : 'L'}${px} ${py}`;
    }
    d += 'Z';
  }
  return d;
}

/** Injects per-click keyframes that spill the incoming theme out of the origin as ink. */
function injectInkKeyframes(x: number, y: number, radius: number): HTMLStyleElement {
  let frames = '';
  for (let i = 0; i <= INK_FRAMES; i++) {
    const p = i / INK_FRAMES;
    const pos = (p * 100).toFixed(1).replace(/\.0$/, '');
    frames += `${pos}% { clip-path: path("${inkPath(x, y, p, radius)}"); }`;
  }
  const style = document.createElement('style');
  style.id = INK_STYLE_ID;
  style.textContent =
    `@keyframes theme-ink-reveal { ${frames} } ` +
    `::view-transition-new(root) {` +
    ` animation: theme-ink-reveal ${INK_DURATION_MS}ms cubic-bezier(0.22, 1, 0.36, 1) both;` +
    ` }`;
  document.head.appendChild(style);
  return style;
}

/** Runs a theme change inside an ink-spill View Transition when supported. */
export function runThemeTransition(
  origin: TransitionOrigin | undefined,
  apply: () => void
): void {
  const reducedMotion =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const doc =
    typeof document !== 'undefined'
      ? (document as Document & {
          startViewTransition?: (cb: () => void) => {
            ready?: Promise<void>;
            finished?: Promise<void>;
          };
          activeViewTransition?: unknown;
        })
      : null;
  const startVT = doc?.startViewTransition;

  if (!doc || !startVT || reducedMotion || inFlight || doc.activeViewTransition) {
    apply();
    return;
  }

  inFlight = true;
  const { x, y } = origin ?? getTransitionOrigin();
  const r = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y)
  );
  const root = document.documentElement.style;
  root.setProperty('--vt-x', `${x}px`);
  root.setProperty('--vt-y', `${y}px`);
  root.setProperty('--vt-r', `${r}px`);

  let style: HTMLStyleElement | null = null;
  const supportsInk =
    typeof CSS !== 'undefined' &&
    typeof CSS.supports === 'function' &&
    CSS.supports('clip-path', 'path("M0 0")');

  try {
    if (supportsInk) {
      document.getElementById(INK_STYLE_ID)?.remove();
      style = injectInkKeyframes(x, y, r);
    }
    const transition = startVT.call(doc, () => {
      flushSync(apply);
    });
    transition?.ready?.catch(() => {});
    const cleanup = () => {
      style?.remove();
      inFlight = false;
    };
    if (transition?.finished) {
      transition.finished.then(cleanup, cleanup);
    } else {
      inFlight = false;
      window.setTimeout(() => style?.remove(), INK_DURATION_MS + 100);
    }
  } catch {
    inFlight = false;
    style?.remove();
    apply();
  }
}
