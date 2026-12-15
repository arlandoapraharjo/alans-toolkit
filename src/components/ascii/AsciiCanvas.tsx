import { useEffect, useRef } from 'react';
import { findPreset } from '../../lib/asciiGallery';
import type { ImportedAsciiItem } from '../../types/ascii';

interface AsciiCanvasProps {
  presetId?: string;
  imported?: ImportedAsciiItem;
  inkColor: string;
  useOriginalColors?: boolean;
  speed?: number;
  fontSize?: number;
  opacity?: number;
  paused?: boolean;
  className?: string;
}

/** Lightweight, visibility-aware canvas renderer shared by the workspace backdrop and gallery previews. */
export function AsciiCanvas({
  presetId,
  imported,
  inkColor,
  useOriginalColors = false,
  speed = 1,
  fontSize = 13,
  opacity = 1,
  paused = false,
  className,
}: AsciiCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (!imported && (!presetId || presetId === 'off')) return;

    const preset = imported ? undefined : findPreset(presetId ?? '');
    if (!imported && !preset) return;

    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = canvas.getContext('2d');
    } catch {
      return;
    }
    if (!ctx) return;

    const reducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let width = 0;
    let height = 0;
    let dpr = 1;
    const state: Record<string, unknown> = {};
    const startMs = performance.now();
    let lastDrawMs = -Infinity;

    const measure = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      dpr = Math.min(1.5, window.devicePixelRatio || 1);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
    };

    const drawFrame = (nowMs: number) => {
      if (!ctx || width <= 1 || height <= 1) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      ctx.textBaseline = 'top';

      const elapsedSec = ((nowMs - startMs) / 1000) * speed;

      if (imported) {
        const frameCount = imported.frames.length;
        if (!frameCount) return;
        const fIdx = Math.floor(elapsedSec * imported.fps) % frameCount;
        const frame = imported.frames[fIdx] ?? '';
        const colors = useOriginalColors ? imported.frameColors?.[fIdx] : undefined;

        const charAspect = 0.58;
        const cellH = Math.min(height / imported.rows, width / (imported.cols * charAspect));
        const cellW = cellH * charAspect;
        const totalW = cellW * imported.cols;
        const totalH = cellH * imported.rows;
        const offsetX = (width - totalW) * 0.5;
        const offsetY = (height - totalH) * 0.5;
        const pxFont = Math.max(4, cellH * 0.92);

        ctx.font = `${pxFont}px 'Geist Mono Variable', 'Geist Mono', ui-monospace, monospace`;
        let prevColor = '';
        if (!colors) ctx.fillStyle = inkColor;

        for (let y = 0; y < imported.rows; y++) {
          for (let x = 0; x < imported.cols; x++) {
            const idx = y * imported.cols + x;
            const ch = frame[idx];
            if (!ch || ch === ' ') continue;
            if (colors) {
              const hex = colors.slice(idx * 6, idx * 6 + 6);
              if (hex.length === 6) {
                const nextColor = `#${hex}`;
                if (nextColor !== prevColor) {
                  ctx.fillStyle = nextColor;
                  prevColor = nextColor;
                }
              }
            }
            ctx.fillText(ch, offsetX + x * cellW, offsetY + y * cellH);
          }
        }
        return;
      }

      if (!preset) return;
      const cellW = Math.max(4, fontSize * 0.62);
      const cellH = Math.max(6, fontSize);
      const cols = Math.max(12, Math.floor(width / cellW));
      const rows = Math.max(8, Math.floor(height / cellH));
      const grid = preset.render(cols, rows, elapsedSec, state);

      ctx.font = `${fontSize}px 'Geist Mono Variable', 'Geist Mono', ui-monospace, monospace`;
      ctx.fillStyle = inkColor;
      for (let y = 0; y < grid.rows; y++) {
        for (let x = 0; x < grid.cols; x++) {
          const ch = grid.chars[y * grid.cols + x];
          if (!ch || ch === ' ') continue;
          ctx.fillText(ch, x * cellW, y * cellH);
        }
      }
    };

    const targetFps = imported ? Math.min(24, Math.max(4, imported.fps * speed)) : 18;
    const minInterval = 1000 / targetFps;

    const tick = (nowMs: number) => {
      if (paused || document.hidden) return;
      if (nowMs - lastDrawMs >= minInterval) {
        lastDrawMs = nowMs;
        drawFrame(nowMs);
      }
      if (!reducedMotion) {
        rafId = requestAnimationFrame(tick);
      }
    };

    measure();
    drawFrame(performance.now());

    const observer =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            measure();
            drawFrame(performance.now());
          })
        : null;
    observer?.observe(canvas);

    const onVisibility = () => {
      if (!document.hidden && !paused && !reducedMotion) {
        cancelAnimationFrame(rafId);
        lastDrawMs = -Infinity;
        rafId = requestAnimationFrame(tick);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    if (!paused && !reducedMotion) {
      rafId = requestAnimationFrame(tick);
    }

    return () => {
      cancelAnimationFrame(rafId);
      observer?.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [presetId, imported, inkColor, useOriginalColors, speed, fontSize, paused]);

  if (!imported && (!presetId || presetId === 'off')) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{ opacity }}
      className={className}
    />
  );
}
