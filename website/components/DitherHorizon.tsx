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
 * Airy, free-flowing pixel-dither cloud field layered behind the Contact section.
 * Spreads organically across the full footer with asymmetric billowing plumes and loose floating pixels,
 * using continuous radial attenuation around typography so there are zero hard edges or boxed seams.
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
    let height = 420;
    let drift = 0;
    let lastTick = performance.now();
    let rafId = 0;

    const resize = () => {
      const rect = canvas.parentElement?.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect?.width ?? window.innerWidth));
      height = Math.max(280, Math.floor(rect?.height ?? 420));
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
      const isMobile = width < 768;
      const isLight = isLightRef.current;
      const px = isMobile ? 4 : 5;
      const cols = Math.ceil(width / px);
      const rows = Math.ceil(height / px);

      const mistColor = isLight ? 'rgba(91, 90, 87, 0.19)' : 'rgba(237, 237, 232, 0.14)';
      const bodyColor = isLight ? 'rgba(230, 62, 14, 0.3)' : 'rgba(186, 52, 12, 0.36)';
      const crestColor = isLight ? 'rgba(255, 61, 0, 0.64)' : 'rgba(255, 61, 0, 0.7)';

      const mistRects: number[] = [];
      const bodyRects: number[] = [];
      const crestRects: number[] = [];

      const shimmerStep = Math.floor(drift * 7);
      const scaleX = isMobile ? 0.036 : 0.022;
      const scaleY = isMobile ? 0.044 : 0.03;

      for (let r = 0; r < rows; r++) {
        const ny = r / Math.max(1, rows - 1);
        // Very gentle entry from the top of Contact so loose floaters can drift high up freely
        const verticalMask = smoothstep(0.02, 0.88, ny);
        if (verticalMask <= 0.02) continue;

        const bayerRow = BAYER_4X4[r & 3];

        for (let c = 0; c < cols; c++) {
          const nx = c / Math.max(1, cols);

          // Free asymmetric billows across the width (stronger sweep right & lower-left, organic air pockets)
          const widthSweep = 0.58 + 0.42 * smoothstep(0.24, 0.88, nx);

          // Continuous radial softening behind "Say hi! Let's talk" (no rectangular cutoff!)
          const titleDx = (nx - 0.28) * 1.15;
          const titleDy = (ny - 0.44) * 1.25;
          const titleDist = Math.hypot(titleDx, titleDy);
          const titleOpen = smoothstep(0.16, 0.62, titleDist);
          const headlineSoft = 0.34 + 0.66 * titleOpen;

          const envelope = verticalMask * widthSweep * headlineSoft;
          if (envelope <= 0.03) continue;

          const qx = Math.floor(c / 2) * 2;
          const qy = Math.floor(r / 2) * 2;

          const n = fbm(qx * scaleX + drift, qy * scaleY - drift * 0.14);
          // Loose high-altitude floating pixel specks across the Contact section
          const floater = hash2D(c + shimmerStep, r * 3) > 0.935 ? 0.24 * smoothstep(0.08, 0.75, ny) : 0;
          const fringe = hash2D(c - shimmerStep, r) * 0.08;

          const density = (n * 1.14 - 0.24 + fringe) * envelope + floater;
          if (density <= 0.04) continue;

          const bayer = bayerRow[c & 3];
          if (density <= bayer) continue;

          const x = c * px;
          const y = r * px;
          const excess = density - bayer;

          // Smooth continuous color softening near headline so mist floats naturally without a box seam
          const quiet = 1 - titleOpen;
          const crestThreshold = 0.33 + quiet * 0.48;
          const bodyThreshold = 0.17 + quiet * 0.3;

          if (excess > crestThreshold && n > 0.54 && ny > 0.42) {
            crestRects.push(x, y);
          } else if (excess > bodyThreshold && ny > 0.26) {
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
      { rootMargin: '180px' }
    );
    observer.observe(canvas);

    const tick = (now: number) => {
      if (inView && !document.hidden && now - lastTick >= 125) {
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
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="absolute inset-0 z-0 pointer-events-none select-none print:hidden"
    />
  );
}
