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

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Calm closing pixel-dither horizon along the bottom edge of Contact,
 * mirroring the Hero dithered pixel-cloud sky as a bookend.
 */
export function DitherHorizon() {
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
    let inView = false;
    let width = 0;
    let height = 96;
    let drift = 0;
    let lastTick = performance.now();
    let rafId = 0;

    const resize = () => {
      const rect = canvas.parentElement?.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect?.width ?? window.innerWidth));
      height = width < 640 ? 72 : 96;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      const isLight = isLightRef.current;
      const px = width < 640 ? 4 : 5;
      const cols = Math.ceil(width / px);
      const rows = Math.ceil(height / px);

      const mistColor = isLight ? 'rgba(91, 90, 87, 0.2)' : 'rgba(237, 237, 232, 0.14)';
      const bodyColor = isLight ? 'rgba(230, 62, 14, 0.3)' : 'rgba(186, 52, 12, 0.36)';
      const crestColor = isLight ? 'rgba(255, 61, 0, 0.62)' : 'rgba(255, 61, 0, 0.65)';

      const mistRects: number[] = [];
      const bodyRects: number[] = [];
      const crestRects: number[] = [];

      for (let r = 0; r < rows; r++) {
        // Rises gently from top (0) toward the bottom edge (1)
        const ny = r / Math.max(1, rows - 1);
        const verticalMask = smoothstep(0.08, 1.0, ny);
        if (verticalMask <= 0.03) continue;

        const bayerRow = BAYER_4X4[r & 3];

        for (let c = 0; c < cols; c++) {
          const qx = Math.floor(c / 2) * 2;
          const qy = Math.floor(r / 2) * 2;
          const wave =
            valueNoise2D(qx * 0.038 + drift, qy * 0.07) * 0.68 +
            valueNoise2D(qx * 0.085 - drift * 0.6, qy * 0.12) * 0.32;

          const density = (wave * 0.92 + 0.16) * verticalMask;
          const bayer = bayerRow[c & 3];
          if (density <= bayer) continue;

          const x = c * px;
          const y = r * px;
          const excess = density - bayer;
          if (excess > 0.34 && ny > 0.58) {
            crestRects.push(x, y);
          } else if (excess > 0.15) {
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
      if (inView && !document.hidden && now - lastTick >= 130) {
        const dt = Math.min(0.25, (now - lastTick) / 1000);
        lastTick = now;
        drift += dt * 0.12;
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
  }, []);

  return (
    <div className="relative w-full overflow-hidden pointer-events-none select-none print:hidden" aria-hidden="true">
      <canvas ref={canvasRef} className="block w-full" />
    </div>
  );
}
