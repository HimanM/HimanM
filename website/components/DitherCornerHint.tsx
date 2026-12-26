'use client';

import { useEffect, useRef } from 'react';
import { useTheme } from 'next-themes';

const BAYER_4X4 = [
  [0 / 16, 8 / 16, 2 / 16, 10 / 16],
  [12 / 16, 4 / 16, 14 / 16, 6 / 16],
  [3 / 16, 11 / 16, 1 / 16, 9 / 16],
  [15 / 16, 7 / 16, 13 / 16, 5 / 16],
];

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
 * Whisper-light top-right corner pixel-dither mist for secondary pages (/projects, /projects/[slug], /resume).
 * Intentionally sparse and low-contrast so it echoes the Hero sky motif without distracting from reading content.
 * Always hidden in print / PDF export.
 */
export function DitherCornerHint({ seed = 0 }: { seed?: number }) {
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
    let height = 240;
    let drift = seed * 3.7;
    let lastTick = performance.now();
    let rafId = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width || 480));
      height = Math.max(160, Math.floor(rect.height || 240));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      const isLight = isLightRef.current;
      const px = width < 480 ? 4 : 5;
      const cols = Math.ceil(width / px);
      const rows = Math.ceil(height / px);

      // Deliberately whisper-light opacity tiers for sub-page calm
      const mistColor = isLight ? 'rgba(91, 90, 87, 0.13)' : 'rgba(237, 237, 232, 0.09)';
      const bodyColor = isLight ? 'rgba(230, 62, 14, 0.18)' : 'rgba(186, 52, 12, 0.22)';
      const crestColor = isLight ? 'rgba(255, 61, 0, 0.42)' : 'rgba(255, 61, 0, 0.46)';

      const mistRects: number[] = [];
      const bodyRects: number[] = [];
      const crestRects: number[] = [];

      const shimmerStep = Math.floor(drift * 6);
      const scaleX = 0.036;
      const scaleY = 0.044;

      for (let r = 0; r < rows; r++) {
        const ny = (r + 0.5) / rows;
        const bayerRow = BAYER_4X4[r & 3];

        // Keep breathing room right under fixed navbar links
        const navBreath = 0.25 + 0.75 * smoothstep(0.06, 0.34, ny);

        for (let c = 0; c < cols; c++) {
          const nx = (c + 0.5) / cols;

          // Smooth radial falloff anchored to the upper-right corner
          const dx = (1 - nx) * 1.1;
          const dy = Math.max(0, ny - 0.12) * 1.15;
          const cornerDist = Math.hypot(dx, dy);
          const cornerMask = 1 - smoothstep(0.08, 0.92, cornerDist);
          if (cornerMask <= 0.02) continue;

          const qx = Math.floor(c / 2) * 2;
          const qy = Math.floor(r / 2) * 2;
          const n = fbm(qx * scaleX - drift, qy * scaleY + drift * 0.12);
          const fringe = hash2D(c + shimmerStep, r + seed * 17) * 0.06;

          const density = (n * 0.92 - 0.28 + fringe) * cornerMask * navBreath;
          if (density <= 0.04) continue;

          const bayer = bayerRow[c & 3];
          if (density <= bayer) continue;

          const x = c * px;
          const y = r * px;
          const excess = density - bayer;

          if (excess > 0.26 && n > 0.58 && cornerDist < 0.42) {
            crestRects.push(x, y);
          } else if (excess > 0.14 && cornerDist < 0.62) {
            bodyRects.push(x, y);
          } else {
            mistRects.push(x, y);
          }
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
      if (inView && !document.hidden && now - lastTick >= 150) {
        const dt = Math.min(0.25, (now - lastTick) / 1000);
        lastTick = now;
        drift += dt * 0.09;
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
  }, [seed]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none select-none print:hidden absolute top-0 right-0 z-0 w-[min(100%,540px)] h-[220px] sm:h-[260px]"
    />
  );
}
