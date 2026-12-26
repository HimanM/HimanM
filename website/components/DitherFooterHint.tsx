'use client';

import { useEffect, useRef } from 'react';
import { useTheme } from 'next-themes';

const BAYER_4X4 = [
  [0 / 16, 8 / 16, 2 / 16, 10 / 16],
  [12 / 16, 4 / 16, 14 / 16, 6 / 16],
  [3 / 16, 11 / 16, 1 / 16, 9 / 16],
  [15 / 16, 7 / 16, 13 / 16, 5 / 16],
];

type PixelTier = 0 | 1 | 2;

interface HintPixel {
  homeX: number;
  homeY: number;
  tier: PixelTier;
  phase: number;
  driftAmp: number;
  bobAmp: number;
  speed: number;
}

function hash2D(ix: number, iy: number): number {
  let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function valueNoise2D(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const u = fx * fx * (3 - 2 * fx);
  const v = fy * fy * (3 - 2 * fy);
  const a = hash2D(ix, iy);
  const b = hash2D(ix + 1, iy);
  const c = hash2D(ix, iy + 1);
  const d = hash2D(ix + 1, iy + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

function fbm(x: number, y: number): number {
  let value = 0;
  let amp = 0.54;
  let freq = 1;
  for (let i = 0; i < 3; i++) {
    value += amp * valueNoise2D(x * freq, y * freq);
    freq *= 2.05;
    amp *= 0.48;
  }
  return value;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Whisper-light bottom pixel-dither footer accent for secondary pages (/projects, /projects/[slug], /resume)
 * and the floating Resume modal sheet. Matches the sparse Hero sky density & lively stepped breeze,
 * and is always hidden in print / PDF export.
 */
export function DitherFooterHint({ seed = 0, compact = false }: { seed?: number; compact?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { resolvedTheme } = useTheme();
  const isLightRef = useRef(false);
  const redrawRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    isLightRef.current = resolvedTheme === 'light';
    redrawRef.current?.();
  }, [resolvedTheme]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reducedMotion = reducedMotionQuery.matches;
    let inView = true;
    let width = 0;
    let height = compact ? 76 : 120;
    let px = 4;
    let pixels: HintPixel[] = [];
    let ambientTime = seed * 2.1;
    let lastTick = performance.now();
    let rafId = 0;

    const buildPixels = () => {
      px = compact || width < 640 ? 4 : 5;
      const stride = compact ? 9 : 10;
      const cols = Math.ceil(width / stride);
      const rows = Math.ceil(height / stride);
      const next: HintPixel[] = [];

      const scaleX = 0.055;
      const scaleY = 0.08;

      for (let r = 0; r < rows; r++) {
        const ny = (r + 0.5) / rows;
        // Fade gracefully up from the bottom edge
        const verticalMask = smoothstep(0.08, 0.94, ny);
        if (verticalMask <= 0.04) continue;

        const bayerRow = BAYER_4X4[r & 3];

        for (let c = 0; c < cols; c++) {
          const nx = (c + 0.5) / cols;
          // Gentle wave across width (slightly airier in center where footer text sits)
          const edgeFocus = 0.55 + 0.45 * smoothstep(0.15, 0.85, Math.abs(nx - 0.45) * 1.8);

          const qx = Math.floor(c / 2) * 2;
          const qy = Math.floor(r / 2) * 2;
          const n = fbm(qx * scaleX + seed * 2.7, qy * scaleY + seed * 1.3);
          const jitter = hash2D(c * 13 + seed * 7, r * 19 + 5) * 0.08;

          const density = (n * 0.95 - 0.34 + jitter) * verticalMask * edgeFocus;
          if (density <= 0.06) continue;

          const bayer = bayerRow[c & 3];
          if (density <= bayer) continue;

          const excess = density - bayer;
          if (excess < 0.09 && hash2D(c * 29 + seed, r * 31) > 0.5) continue;

          let tier: PixelTier = 0;
          if (excess > 0.24 && n > 0.56 && ny > 0.55) {
            tier = 2;
          } else if (excess > 0.13 && ny > 0.35) {
            tier = 1;
          }

          next.push({
            homeX: Math.round((c * stride + (stride - px) * 0.5) / px) * px,
            homeY: Math.round((r * stride + (stride - px) * 0.5) / px) * px,
            tier,
            phase: hash2D(c * 47 + seed, r * 53) * Math.PI * 2,
            driftAmp: 1.4 + hash2D(c * 61, r * 67) * 1.2,
            bobAmp: 0.5 + hash2D(c * 71, r * 73) * 0.6,
            speed: 0.75 + hash2D(c * 79, r * 83) * 0.7,
          });
        }
      }

      pixels = next;
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width || canvas.parentElement?.clientWidth || 640));
      height = Math.max(compact ? 64 : 96, Math.floor(rect.height || (compact ? 76 : 120)));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      buildPixels();
      draw();
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      const isLight = isLightRef.current;

      const mistColor = isLight ? 'rgba(91, 90, 87, 0.16)' : 'rgba(237, 237, 232, 0.11)';
      const bodyColor = isLight ? 'rgba(230, 62, 14, 0.24)' : 'rgba(196, 56, 14, 0.28)';
      const crestColor = isLight ? 'rgba(255, 61, 0, 0.58)' : 'rgba(255, 61, 0, 0.62)';

      const mistRects: number[] = [];
      const bodyRects: number[] = [];
      const crestRects: number[] = [];

      const shimmerTick = Math.floor(ambientTime * 6);

      for (let i = 0; i < pixels.length; i++) {
        const p = pixels[i];
        if (p.tier === 0 && Math.sin(p.phase + shimmerTick * 0.5) < -0.58) continue;

        const dx = Math.round(Math.sin(ambientTime * 0.9 * p.speed + p.phase) * p.driftAmp) * px;
        const dy = Math.round(Math.cos(ambientTime * 0.7 * p.speed + p.phase * 1.2) * p.bobAmp) * px;

        const x = p.homeX + dx;
        const y = p.homeY + dy;

        if (p.tier === 2) {
          crestRects.push(x, y);
        } else if (p.tier === 1) {
          bodyRects.push(x, y);
        } else {
          mistRects.push(x, y);
        }
      }

      if (mistRects.length > 0) {
        ctx.fillStyle = mistColor;
        for (let i = 0; i < mistRects.length; i += 2) {
          ctx.fillRect(mistRects[i], mistRects[i + 1], px, px);
        }
      }
      if (bodyRects.length > 0) {
        ctx.fillStyle = bodyColor;
        for (let i = 0; i < bodyRects.length; i += 2) {
          ctx.fillRect(bodyRects[i], bodyRects[i + 1], px, px);
        }
      }
      if (crestRects.length > 0) {
        ctx.fillStyle = crestColor;
        for (let i = 0; i < crestRects.length; i += 2) {
          ctx.fillRect(crestRects[i], crestRects[i + 1], px, px);
        }
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        inView = entries.some((entry) => entry.isIntersecting);
      },
      { rootMargin: '120px' }
    );
    observer.observe(canvas);

    const tick = (now: number) => {
      if (inView && !document.hidden && now - lastTick >= 95) {
        const dt = Math.min(0.25, (now - lastTick) / 1000);
        lastTick = now;
        ambientTime += dt;
        draw();
      }
      rafId = requestAnimationFrame(tick);
    };

    const onReducedMotionChange = () => {
      reducedMotion = reducedMotionQuery.matches;
      if (reducedMotion && rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
        draw();
      } else if (!reducedMotion && !rafId) {
        lastTick = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };

    redrawRef.current = draw;
    resize();

    window.addEventListener('resize', resize, { passive: true });
    reducedMotionQuery.addEventListener('change', onReducedMotionChange);

    if (!reducedMotion) {
      lastTick = performance.now();
      rafId = requestAnimationFrame(tick);
    }

    return () => {
      redrawRef.current = null;
      observer.disconnect();
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      reducedMotionQuery.removeEventListener('change', onReducedMotionChange);
    };
  }, [seed, compact]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none select-none print:hidden absolute bottom-0 left-0 right-0 z-0 w-full ${
        compact ? 'h-[76px]' : 'h-[120px] md:h-[140px]'
      }`}
    />
  );
}
