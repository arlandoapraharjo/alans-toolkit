import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  PIXEL_BURST_EVENT,
  emitDissolveFromElement,
  emitElementPixelBurst,
  emitPixelBurst,
  readPixelEffectsEnabled,
  savePixelEffectsEnabled,
  type PixelBurstDetail,
} from './pixelBurst';

beforeEach(() => {
  localStorage.clear();
});

describe('pixelBurst', () => {
  it('persists pixel effects preference with enabled default', () => {
    expect(readPixelEffectsEnabled()).toBe(true);
    savePixelEffectsEnabled(false);
    expect(readPixelEffectsEnabled()).toBe(false);
    savePixelEffectsEnabled(true);
    expect(readPixelEffectsEnabled()).toBe(true);
  });

  it('dispatches burst events with coordinates and kind', () => {
    const spy = vi.fn();
    const handler = (e: Event) => spy((e as CustomEvent<PixelBurstDetail>).detail);
    window.addEventListener(PIXEL_BURST_EVENT, handler);

    emitPixelBurst({ x: 50, y: 80, kind: 'celebrate' });
    expect(spy).toHaveBeenCalledWith({ x: 50, y: 80, kind: 'celebrate' });

    const btn = document.createElement('button');
    btn.getBoundingClientRect = () =>
      ({ left: 10, top: 20, width: 20, height: 10, right: 30, bottom: 30, x: 10, y: 20, toJSON: () => {} }) as DOMRect;
    emitElementPixelBurst(btn, 'add');
    expect(spy).toHaveBeenLastCalledWith({ x: 20, y: 25, kind: 'add' });

    window.removeEventListener(PIXEL_BURST_EVENT, handler);
  });

  it('emits an ASCII dissolve spanning the text element box', () => {
    const spy = vi.fn();
    const handler = (e: Event) => spy((e as CustomEvent<PixelBurstDetail>).detail);
    window.addEventListener(PIXEL_BURST_EVENT, handler);

    const title = document.createElement('span');
    title.textContent = 'Ship release';
    title.style.color = 'rgb(236, 236, 239)';
    title.getBoundingClientRect = () =>
      ({ left: 12, top: 30, width: 120, height: 18, right: 132, bottom: 48, x: 12, y: 30, toJSON: () => {} }) as DOMRect;

    emitDissolveFromElement(title);
    expect(spy).toHaveBeenCalledWith(
      expect.objectContaining({
        x: 12,
        y: 30,
        kind: 'dissolve',
        text: 'Ship release',
        width: 120,
        height: 18,
      })
    );

    const empty = document.createElement('span');
    empty.getBoundingClientRect = title.getBoundingClientRect;
    emitDissolveFromElement(empty);
    expect(spy).toHaveBeenCalledTimes(1);

    window.removeEventListener(PIXEL_BURST_EVENT, handler);
  });
});
