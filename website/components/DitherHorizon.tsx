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

interface FooterPixel {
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
 * Calm, sparse, lively pixel-dither field behind the Contact section — matching the refined Hero sky density
 * with loose drifting embers/mist and continuous radial softening behind "Say hi! Let's talk".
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
    let px = 5;
    let pixels: FooterPixel[] = [];
    let ambientTime = 0;
    let lastTick = performance.now();
    let rafId = 0;

    const buildPixels = () => {
      const isMobile = width < 768;
      px = isMobile ? 4 : 5;
      // Match the calm, uncluttered sparse stride of the Hero sky
      const stride = isMobile ? 8 : 10;
      const cols = Math.ceil(width / stride);
      const rows = Math.ceil(height / stride);
      const next: FooterPixel[] = [];

      const scaleX = isMobile ? 0.062 : 0.042;
      const scaleY = isMobile ? 0.072 : 0.052;

      for (let r = 0; r < rows; r++) {
        const ny = (r + 0.5) / rows;
        const verticalMask = smoothstep(0.06, 0.92, ny);
        if (verticalMask <= 0.03) continue;

        const bayerRow = BAYER_4X4[r & 3];

        for (let c = 0; c < cols; c++) {
          const nx = (c + 0.5) / cols;

          // Asymmetric airy sweep across right and lower edges
          const widthSweep = 0.42 + 0.58 * smoothstep(0.22, 0.88, nx);

          // Continuous radial softening behind "Say hi! Let's talk"
          const titleDx = (nx - 0.28) * 1.15;
          const titleDy = (ny - 0.45) * 1.25;
          const titleDist = Math.hypot(titleDx, titleDy);
          const titleOpen = smoothstep(0.18, 0.62, titleDist);
          const headlineSoft = 0.22 + 0.78 * titleOpen;

          const envelope = verticalMask * widthSweep * headlineSoft;
          if (envelope <= 0.05) continue;

          const qx = Math.floor(c / 2) * 2;
          const qy = Math.floor(r / 2) * 2;
          const n = fbm(qx * scaleX + 3.2, qy * scaleY + 1.8);
          const jitter = hash2D(c * 17 + 3, r * 23 + 7) * 0.08;

          const density = (n * 1.02 - 0.34 + jitter) * envelope;
          if (density <= 0.06) continue;

          const bayer = bayerRow[c & 3];
          if (density <= bayer) continue;

          const excess = density - bayer;
          const keepRand = hash2D(c * 31 + 9, r * 37 + 5);
          if (excess < 0.09 && keepRand > 0.52) continue;

          let tier: PixelTier = 0;
          const quiet = 1 - titleOpen;
          if (excess > 0.25 + quiet * 0.35 && n > 0.55 && ny > 0.42) {
            tier = 2;
          } else if (excess > 0.13 + quiet * 0.25 && ny > 0.24) {
            tier = 1;
          }

          next.push({
            homeX: Math.round((c * stride + (stride - px) * 0.5) / px) * px,
            homeY: Math.round((r * stride + (stride - px) * 0.5) / px) * px,
            tier,
            phase: hash2D(c * 53, r * 59) * Math.PI * 2,
            driftAmp: (tier === 0 ? 2.2 : 1.6) + hash2D(c * 61, r * 67) * 1.3,
            bobAmp: 0.6 + hash2D(c * 71, r * 73) * 0.8,
            speed: 0.75 + hash2D(c * 79, r * 83) * 0.7,
          });
        }
      }

      pixels = next;
    };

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
      buildPixels();
      draw();
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      const isLight = isLightRef.current;

      const mistColor = isLight ? 'rgba(91, 90, 87, 0.22)' : 'rgba(237, 237, 232, 0.15)';
      const bodyColor = isLight ? 'rgba(230, 62, 14, 0.34)' : 'rgba(196, 56, 14, 0.4)';
      const crestColor = isLight ? 'rgba(255, 61, 0, 0.76)' : 'rgba(255, 61, 0, 0.8)';

      const mistRects: number[] = [];
      const bodyRects: number[] = [];
      const crestRects: number[] = [];

      const shimmerTick = Math.floor(ambientTime * 6);

      for (let i = 0; i < pixels.length; i++) {
        const p = pixels[i];
        const shimmerWave = Math.sin(p.phase + shimmerTick * 0.5);
        if (p.tier === 0 && shimmerWave < -0.62) continue;

        const dx = Math.round(Math.sin(ambientTime * 0.95 * p.speed + p.phase) * p.driftAmp) * px;
        const dy = Math.round(Math.cos(ambientTime * 0.72 * p.speed + p.phase * 1.3) * p.bobAmp) * px;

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
      { rootMargin: '180px' }
    );
    observer.observe(canvas);

    const tick = (now: number) => {
      if (inView && !document.hidden && now - lastTick >= 90) {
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
        ambientTime = 0;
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
