'use client';

import { useEffect, useRef } from 'react';
import { useTheme } from 'next-themes';

// Classic 4x4 ordered Bayer matrix normalized to [0, 1)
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
 * Hero dithered pixel-cloud sky mapped to HimanM's obsidian/warm-paper + vermilion (#FF3D00) palette.
 * Drapes cleanly across the empty upper/upper-right hero space, leaves a clear negative-space
 * zone behind the headline and pills, shimmers calmly on a stepped clock, and dissolves cell-by-cell on scroll.
 */
export function DitherCloudSky() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { resolvedTheme } = useTheme();
  const isLightRef = useRef(false);
  const triggerRedrawRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    isLightRef.current = resolvedTheme === 'light';
    triggerRedrawRef.current?.();
  }, [resolvedTheme]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reducedMotion = reducedMotionQuery.matches;

    let width = 0;
    let height = 0;
    let scrollProgress = 0;
    let drift = 0;
    let lastTick = performance.now();
    let rafId = 0;

    // Stepped ~9 FPS clock gives authentic pixel-dither cadence at near-zero CPU cost
    const FRAME_INTERVAL_MS = 110;

    const updateScroll = () => {
      const heroSpan = Math.max(1, window.innerHeight * 0.72);
      scrollProgress = Math.max(0, Math.min(1, window.scrollY / heroSpan));
    };

    const resize = () => {
      const rect = canvas.parentElement?.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect?.width ?? window.innerWidth));
      height = Math.max(1, Math.floor(rect?.height ?? window.innerHeight));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      updateScroll();
      draw();
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);

      // Once scrolled cleanly out of hero, keep canvas empty
      if (scrollProgress >= 0.99) return;

      const isMobile = width < 768;
      const isLight = isLightRef.current;

      // Crisp square pixel size (quantized grid)
      const px = isMobile ? 4 : 5;
      const cols = Math.ceil(width / px);
      // Only compute down to ~68% of hero height (bottom stays 100% pure negative space)
      const maxYRatio = isMobile ? 0.46 : 0.68;
      const rows = Math.ceil((height * maxYRatio) / px);

      // Stepped theme palettes mapped to #0C0C0B / #F0EDE5 + #FF3D00
      const mistColor = isLight ? 'rgba(91, 90, 87, 0.22)' : 'rgba(237, 237, 232, 0.16)';
      const bodyColor = isLight ? 'rgba(230, 62, 14, 0.34)' : 'rgba(186, 52, 12, 0.42)';
      const crestColor = isLight ? 'rgba(255, 61, 0, 0.68)' : 'rgba(255, 61, 0, 0.72)';

      // Batch rectangles by tone for minimal canvas state changes
      const mistRects: number[] = [];
      const bodyRects: number[] = [];
      const crestRects: number[] = [];

      // Scroll-driven upward lift and Bayer threshold evaporation
      const dissolve = scrollProgress * 0.72;
      const liftRows = scrollProgress * rows * 0.22;

      for (let r = 0; r < rows; r++) {
        const ny = (r + liftRows) / Math.max(1, height / px);
        if (ny < 0 || ny > maxYRatio) continue;

        // Vertical cloud envelope: clear top navbar band (~72px), strongest across upper sky, cleanly cleared below
        const topSoftness = smoothstep(isMobile ? 0.08 : 0.085, isMobile ? 0.16 : 0.17, ny);
        const bottomFade = 1 - smoothstep(isMobile ? 0.27 : 0.32, maxYRatio, ny);
        const verticalMask = topSoftness * bottomFade;
        if (verticalMask <= 0.02) continue;

        const bayerRow = BAYER_4X4[r & 3];

        for (let c = 0; c < cols; c++) {
          const nx = c / Math.max(1, cols);

          // Spatial composition tailored to HimanM's Hero layout:
          // - Desktop: sweeps across the upper sky & upper-right while keeping the top navbar,
          //   left eyebrow/headline ("Himan Manduja"), and far-right SCROLL rail crisp.
          // - Mobile: drapes softly across the open upper band below the navbar and above the eyebrow.
          let spatialMask: number;
          if (isMobile) {
            const sideEdge = 0.65 + 0.35 * smoothstep(0.06, 0.35, nx);
            spatialMask = verticalMask * sideEdge;
          } else {
            // Diagonal sky sweep heavier on upper-right (nx > 0.30) with soft wisps on upper-left
            const rightBias = 0.34 + 0.66 * smoothstep(0.16, 0.72, nx);
            // Carve clean negative space behind the left-aligned eyebrow & Hero headline
            const headlineClear =
              1 - (1 - smoothstep(0.36, 0.72, nx)) * smoothstep(0.22, 0.44, ny);
            // Keep far-right vertical SCROLL indicator strip clean
            const scrollRailClear =
              1 - 0.88 * smoothstep(0.9, 0.96, nx) * smoothstep(0.1, 0.46, ny);
            spatialMask = verticalMask * rightBias * headlineClear * scrollRailClear;
          }

          if (spatialMask <= 0.05) continue;

          // Quantize sampling slightly onto 2x2 macro-cells for stepped pixel-cloud shelves
          const qx = Math.floor(c / 2) * 2;
          const qy = Math.floor(r / 2) * 2;

          // Slow horizontal cloud drift + subtle vertical billow
          const scaleX = isMobile ? 0.048 : 0.032;
          const scaleY = isMobile ? 0.068 : 0.05;
          const n1 = fbm(qx * scaleX - drift, qy * scaleY + drift * 0.18);
          // Secondary fine fringe noise keeps edges shimmering subtly
          const fringe = hash2D(c + Math.floor(drift * 9), r) * 0.08;

          // Final cloud density in [0, 1]
          const rawDensity = (n1 * 1.18 - 0.24 + fringe) * spatialMask - dissolve;
          if (rawDensity <= 0.04) continue;

          const bayer = bayerRow[c & 3];
          if (rawDensity <= bayer) continue;

          const x = c * px;
          const y = r * px;

          // Assign discrete tone tier by excess density above Bayer threshold
          const excess = rawDensity - bayer;
          if (excess > 0.34 && n1 > 0.56) {
            crestRects.push(x, y);
          } else if (excess > 0.16) {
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

    const tick = (now: number) => {
      if (!document.hidden && scrollProgress < 0.99 && now - lastTick >= FRAME_INTERVAL_MS) {
        const dt = Math.min(0.25, (now - lastTick) / 1000);
        lastTick = now;
        drift += dt * 0.14;
        draw();
      }
      rafId = requestAnimationFrame(tick);
    };

    const onScroll = () => {
      const prev = scrollProgress;
      updateScroll();
      if (Math.abs(scrollProgress - prev) > 0.002) {
        draw();
      }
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

    triggerRedrawRef.current = draw;
    resize();

    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    reducedMotionQuery.addEventListener('change', onReducedMotionChange);

    if (!reducedMotion) {
      lastTick = performance.now();
      rafId = requestAnimationFrame(tick);
    }

    return () => {
      triggerRedrawRef.current = null;
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('scroll', onScroll);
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
