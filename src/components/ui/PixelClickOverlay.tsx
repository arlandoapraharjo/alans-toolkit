import { useEffect, useRef } from 'react';
import {
  PIXEL_BURST_EVENT,
  type PixelBurstDetail,
  type PixelBurstKind,
} from '../../lib/pixelBurst';

interface BurstPiece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  char: string;
  size: number;
  rot: number;
  vRot: number;
  tilt: number;
  vTilt: number;
  isConfetti: boolean;
  dissolve?: boolean;
  life: number;
  maxLife: number;
  color: string;
}

interface PixelClickOverlayProps {
  enabled: boolean;
  accentColor?: string;
}

const MAX_PARTICLES = 240;
const CONFETTI_CHARS = ['*', '+', 'x', 'o', '#', '%', ':'];
const SPARK_CHARS = ['+', '*', '.', ':'];
const CONFETTI_PALETTE = [
  '#65f449',
  '#ff47a3',
  '#ff4f5e',
  '#ffe135',
  '#ff9829',
  '#29b6f6',
  '#9b59ff',
];
const DISSOLVE_CHARS = ['#', '%', '&', '@', '$', '*', '+', '-', '=', ':', ';', '/', '\\', '|', '<', '>', '~', '^'];
const MAX_DISSOLVE_GLYPHS = 44;
const MONO_FONT = '"Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace';

/** Idle-sleeping canvas overlay rendering ASCII sparks at clicks and ASCII confetti falling from the top. */
export function PixelClickOverlay({ enabled, accentColor }: PixelClickOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const accentRef = useRef(accentColor);

  useEffect(() => {
    accentRef.current = accentColor;
  }, [accentColor]);

  useEffect(() => {
    if (!enabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const reducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return;

    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = canvas.getContext('2d');
    } catch {
      return;
    }
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = 0;
    let lastMs = 0;
    const pieces: BurstPiece[] = [];

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
    };

    const pushPiece = (piece: BurstPiece) => {
      if (pieces.length >= MAX_PARTICLES) pieces.shift();
      pieces.push(piece);
    };

    const spawn = (x: number, y: number, kind: PixelBurstKind, detail?: PixelBurstDetail) => {
      const cs = getComputedStyle(document.documentElement);
      const accent = accentRef.current || cs.getPropertyValue('--accent').trim() || '#8b87ff';
      const fg = cs.getPropertyValue('--fg').trim() || '#ececef';
      const isConfetti = kind === 'celebrate';

      if (kind === 'dissolve') {
        const chars = Array.from(detail?.text ?? '');
        const width = detail?.width ?? 0;
        const height = detail?.height ?? 0;
        if (chars.length === 0 || width <= 0 || height <= 0) return;
        const count = Math.min(chars.length, MAX_DISSOLVE_GLYPHS);
        const size = Math.max(10, Math.min(14, height * 0.85));
        for (let i = 0; i < count; i++) {
          const source = chars[Math.floor((i / count) * chars.length)] ?? '#';
          const scrambled = DISSOLVE_CHARS[Math.floor(Math.random() * DISSOLVE_CHARS.length)] ?? source;
          const maxLife = 0.42 + Math.random() * 0.3;
          pushPiece({
            x: x + ((i + 0.5) / count) * width,
            y: y + height / 2,
            vx: (Math.random() - 0.5) * 110,
            vy: -24 - Math.random() * 70,
            char: Math.random() < 0.45 ? source : scrambled,
            size,
            rot: 0,
            vRot: 0,
            tilt: 0,
            vTilt: 0,
            isConfetti: false,
            dissolve: true,
            life: maxLife,
            maxLife,
            color: detail?.color || fg,
          });
        }
      } else if (isConfetti) {
        // Confetti always falls across the top edge, never from the cursor or progress bar.
        const count = kind === 'celebrate' ? 58 : 26;
        for (let i = 0; i < count; i++) {
          const maxLife =
            kind === 'celebrate' ? 2.8 + Math.random() * 1.6 : 2.4 + Math.random() * 1.4;
          pushPiece({
            x: 8 + Math.random() * Math.max(1, width - 16),
            y: -14 - Math.random() * Math.min(160, height * 0.18),
            vx: (Math.random() - 0.5) * 46,
            vy: kind === 'celebrate' ? 150 + Math.random() * 190 : 130 + Math.random() * 160,
            char: CONFETTI_CHARS[Math.floor(Math.random() * CONFETTI_CHARS.length)] ?? '*',
            size: (kind === 'celebrate' ? 13 : 11) + Math.random() * 6,
            rot: (Math.random() - 0.5) * 0.6,
            vRot: (Math.random() - 0.5) * 5,
            tilt: Math.random() * Math.PI * 2,
            vTilt: 3 + Math.random() * 5,
            isConfetti: true,
            life: maxLife,
            maxLife,
            color: CONFETTI_PALETTE[Math.floor(Math.random() * CONFETTI_PALETTE.length)] ?? accent,
          });
        }
      } else {
        const count = kind === 'add' ? 10 : 8;
        const palette = [accent, accent, fg];
        for (let i = 0; i < count; i++) {
          const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.6;
          const speed =
            kind === 'add' ? 44 + Math.random() * 70 : 38 + Math.random() * 62;
          const maxLife =
            kind === 'add' ? 0.34 + Math.random() * 0.12 : 0.28 + Math.random() * 0.1;
          pushPiece({
            x,
            y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 14,
            char: SPARK_CHARS[Math.floor(Math.random() * SPARK_CHARS.length)] ?? '+',
            size: 9 + Math.random() * 4,
            rot: 0,
            vRot: 0,
            tilt: 0,
            vTilt: 0,
            isConfetti: false,
            life: maxLife,
            maxLife,
            color: palette[i % palette.length] ?? accent,
          });
        }
      }

      if (!rafId) {
        lastMs = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };

    const tick = (nowMs: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (nowMs - lastMs) / 1000));
      lastMs = nowMs;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      for (let i = pieces.length - 1; i >= 0; i--) {
        const p = pieces[i]!;
        p.life -= dt;
        if (p.life <= 0 || (p.isConfetti && p.y > height + 24)) {
          pieces.splice(i, 1);
          continue;
        }

        if (p.dissolve) {
          p.vy += 520 * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          if (Math.random() < dt * 22) {
            p.char = DISSOLVE_CHARS[Math.floor(Math.random() * DISSOLVE_CHARS.length)] ?? p.char;
          }
        } else if (p.isConfetti) {
          p.vy += 90 * dt;
          p.x += (p.vx + Math.sin(p.tilt) * 20) * dt;
          p.y += p.vy * dt;
          p.rot += p.vRot * dt;
          p.tilt += p.vTilt * dt;
        } else {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vx *= 0.9;
          p.vy = p.vy * 0.9 + 110 * dt;
        }

        const remaining = p.life / p.maxLife;
        ctx.font = `${p.isConfetti ? Math.round(p.size) : p.size.toFixed(1)}px ${MONO_FONT}`;
        ctx.fillStyle = p.color;

        if (p.isConfetti) {
          ctx.save();
          ctx.globalAlpha = remaining >= 0.3 ? 1 : Math.max(0, remaining / 0.3);
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.scale(Math.cos(p.tilt), 1);
          ctx.fillText(p.char, 0, 0);
          ctx.restore();
        } else {
          ctx.globalAlpha = remaining >= 0.4 ? 1 : Math.max(0, remaining / 0.4);
          ctx.fillText(p.char, Math.round(p.x), Math.round(p.y));
        }
      }
      ctx.globalAlpha = 1;

      if (pieces.length > 0) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = 0;
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      const target = e.target;
      if (target instanceof Element && target.closest('[data-pixel-burst="own"]')) return;
      spawn(e.clientX, e.clientY, 'click');
    };

    const onBurstEvent = (e: Event) => {
      const detail = (e as CustomEvent<PixelBurstDetail>).detail;
      if (!detail) return;
      spawn(detail.x, detail.y, detail.kind, detail);
    };

    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener(PIXEL_BURST_EVENT, onBurstEvent);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener(PIXEL_BURST_EVENT, onBurstEvent);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[100] h-full w-full"
    />
  );
}
