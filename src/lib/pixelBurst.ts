export type PixelBurstKind = 'click' | 'add' | 'celebrate' | 'dissolve';

export interface PixelBurstDetail {
  x: number;
  y: number;
  kind: PixelBurstKind;
  text?: string;
  width?: number;
  height?: number;
  color?: string;
}

export const PIXEL_BURST_EVENT = 'oc:pixel-burst';
const PIXEL_EFFECTS_KEY = 'oc.pixelEffects.v1';

export function readPixelEffectsEnabled(): boolean {
  try {
    const raw = localStorage.getItem(PIXEL_EFFECTS_KEY);
    return raw === null ? true : raw !== 'false';
  } catch {
    return true;
  }
}

export function savePixelEffectsEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(PIXEL_EFFECTS_KEY, String(enabled));
  } catch {
    /* ignore storage errors */
  }
}

/** Dispatches a pixel spark burst at viewport coordinates (x, y). */
export function emitPixelBurst(detail: PixelBurstDetail): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<PixelBurstDetail>(PIXEL_BURST_EVENT, { detail }));
}

/** Emits an ASCII dissolve burst across a text element's box, sampling its glyphs and color. */
export function emitDissolveFromElement(el: Element | null | undefined): void {
  if (!el || typeof window === 'undefined') return;
  const rect = el.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return;
  const text = (el.textContent ?? '').trim();
  if (!text) return;
  let color: string | undefined;
  try {
    color = window.getComputedStyle(el).color || undefined;
  } catch {
    color = undefined;
  }
  emitPixelBurst({
    x: rect.left,
    y: rect.top,
    kind: 'dissolve',
    text,
    width: rect.width,
    height: rect.height,
    color,
  });
}

/** Emits a pixel spark burst centered on a DOM element, if present. */
export function emitElementPixelBurst(el: Element | null | undefined, kind: PixelBurstKind): void {
  if (!el) return;
  const rect = el.getBoundingClientRect();
  if (rect.width === 0 && rect.height === 0) return;
  emitPixelBurst({
    x: rect.left + rect.width / 2,
    y: rect.top + rect.height / 2,
    kind,
  });
}
