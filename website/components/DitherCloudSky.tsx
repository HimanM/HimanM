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

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * Viewport-pinned Hero dithered pixel-cloud sky mapped to HimanM's obsidian/warm-paper + vermilion (#FF3D00) palette.
 * - At rest (y = 0): organic Bayer-dithered pixel clouds spread seamlessly across the Hero, richest in the upper/right sky
 *   and smoothly thinning into subtle, unboxed mist across the main header so there is zero separation seam.
 * - On scroll: pinned to the viewport so the full field visibly streams inward and condenses into a single crisp
 *   dithered square and then a single vermilion pinpoint at screen center before dissolving cleanly into Projects.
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
    let scrollTarget = 0;
    let scrollCurrent = 0;
    let drift = 0;
    let lastAmbientTick = performance.now();
    let lastFrameTime = performance.now();
    let rafId = 0;

    // Stepped ambient shimmer cadence (~8-9 FPS at rest, smooth 60 FPS while scrolling)
    const AMBIENT_INTERVAL_MS = 115;

    const updateScrollTarget = () => {
      const heroSpan = Math.max(1, window.innerHeight * 0.95);
      scrollTarget = Math.max(0, Math.min(1, window.scrollY / heroSpan));
    };

    const resize = () => {
      width = Math.max(1, window.innerWidth);
      height = Math.max(1, window.innerHeight);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      updateScrollTarget();
      scrollCurrent = scrollTarget;
      draw();
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);

      if (scrollCurrent >= 0.995) return;

      const isMobile = width < 768;
      const isLight = isLightRef.current;

      const px = isMobile ? 4 : 5;
      const cols = Math.ceil(width / px);
      const rows = Math.ceil(height / px);

      // Theme-calibrated stepped dither palette (#0C0C0B / #F0EDE5 + #FF3D00)
      const mistColor = isLight ? 'rgba(91, 90, 87, 0.2)' : 'rgba(237, 237, 232, 0.14)';
      const bodyColor = isLight ? 'rgba(230, 62, 14, 0.34)' : 'rgba(186, 52, 12, 0.42)';
      const crestColor = isLight ? 'rgba(255, 61, 0, 0.74)' : 'rgba(255, 61, 0, 0.8)';

      const mistRects: number[] = [];
      const bodyRects: number[] = [];
      const crestRects: number[] = [];

      // Two-stage convergence curve:
      // 0.00 -> 0.68: full-viewport pixel clouds pull inward radially and condense into a tight dithered square
      // 0.68 -> 0.99: the condensed mosaic square collapses into a single glowing vermilion pixel and vanishes
      const gather = smoothstep(0.02, 0.68, scrollCurrent);
      const pinpoint = smoothstep(0.64, 0.97, scrollCurrent);

      // Focal target stays comfortably centered in the viewport throughout the scroll collapse
      const focusX = isMobile ? 0.5 : lerp(0.55, 0.5, gather);
      const focusY = isMobile ? lerp(0.32, 0.48, gather) : lerp(0.38, 0.48, gather);

      const aspect = width / Math.max(1, height);
      const xScale = isMobile ? 1.0 : Math.min(1.6, aspect * 0.82);

      // Outer contraction radius: full viewport -> tight square (~0.085) -> single pixel (~0.006)
      const gatherRadius = lerp(1.6, 0.085, gather) * (1 - pinpoint * 0.93);
      const fadeAll = 1 - smoothstep(0.88, 0.995, scrollCurrent);

      // Bounding box optimization once clouds begin pulling inward
      const boundPad = gatherRadius + 0.16;
      const minC = gather > 0.14 ? Math.max(0, Math.floor((focusX - boundPad / Math.max(0.6, xScale)) * cols)) : 0;
      const maxC = gather > 0.14 ? Math.min(cols - 1, Math.ceil((focusX + boundPad / Math.max(0.6, xScale)) * cols)) : cols - 1;
      const minR = gather > 0.14 ? Math.max(0, Math.floor((focusY - boundPad) * rows)) : 0;
      const maxR = gather > 0.14 ? Math.min(rows - 1, Math.ceil((focusY + boundPad) * rows)) : rows - 1;

      const scaleX = isMobile ? 0.044 : 0.03;
      const scaleY = isMobile ? 0.06 : 0.044;
      const shimmerStep = Math.floor(drift * 8);

      for (let r = minR; r <= maxR; r++) {
        const ny = (r + 0.5) / rows;
        const bayerRow = BAYER_4X4[r & 3];

        // Gentle breathing gradient behind navbar links
        const navBreath = 0.14 + 0.86 * smoothstep(0.04, isMobile ? 0.14 : 0.16, ny);

        for (let c = minC; c <= maxC; c++) {
          const nx = (c + 0.5) / cols;

          // Distance to convergence focal point (Chebyshev-Euclidean blend gives a crisp mosaic square as it condenses)
          const dx = (nx - focusX) * xScale;
          const dy = ny - focusY;
          const euclid = Math.hypot(dx, dy);
          const boxDist = Math.max(Math.abs(dx), Math.abs(dy));
          const dist = lerp(euclid, boxDist, gather * 0.72);

          // Contraction mask pulls outer sky cleanly inward toward the focal point
          const gatherMask =
            gather > 0.005
              ? 1 - smoothstep(gatherRadius * 0.35, Math.max(0.01, gatherRadius), dist)
              : 1;
          if (gatherMask <= 0.01) continue;

          // Continuous radial softening behind the main headline ("Himan Manduja") — zero rectangular seam
          const titleDx = (nx - (isMobile ? 0.45 : 0.3)) * (isMobile ? 1.15 : 1.1);
          const titleDy = (ny - (isMobile ? 0.64 : 0.65)) * 1.3;
          const titleDist = Math.hypot(titleDx, titleDy);
          // 0 right behind headline letters, smoothly rising to 1 in open sky
          const titleOpen = smoothstep(0.14, isMobile ? 0.52 : 0.6, titleDist);

          let restMask: number;
          if (isMobile) {
            const upperWeight = 1 - smoothstep(0.32, 0.96, ny);
            const titleAttenuation = lerp(0.36, 1.0, titleOpen);
            restMask = navBreath * (0.28 + 0.72 * upperWeight) * titleAttenuation;
          } else {
            const upperSky = 1 - smoothstep(0.34, 0.99, ny);
            const rightSweep = 0.5 + 0.5 * smoothstep(0.14, 0.82, nx);
            const titleAttenuation = lerp(0.36, 1.0, titleOpen);
            const scrollRailQuiet = 1 - 0.78 * smoothstep(0.89, 0.96, nx) * smoothstep(0.08, 0.44, ny);
            restMask = navBreath * (0.3 + 0.7 * upperSky) * rightSweep * titleAttenuation * scrollRailQuiet;
          }

          // As scroll pulls pixels inward, the focal core intensifies smoothly so the convergence point pops cleanly
          const coreBoost =
            gather * (1 - smoothstep(0, Math.max(0.012, gatherRadius * 0.88), dist)) * (0.78 + pinpoint * 0.45);
          const envelope = lerp(restMask, 1.0, gather * 0.88) * gatherMask * fadeAll;
          if (envelope <= 0.018 && coreBoost <= 0.04) continue;

          // Radial inward advection: stretches sample coordinates outward as gather rises so clouds visually rush inward
          const pull = 1 + gather * 3.6;
          const sampleX = (focusX + (nx - focusX) * pull) * cols;
          const sampleY = (focusY + (ny - focusY) * pull) * rows;

          // Quantize onto 2x2 macro cells at rest, sharpening to 1x1 pixels as it collapses into a single point
          const quant = gather > 0.45 ? 1 : 2;
          const qx = Math.floor(sampleX / quant) * quant;
          const qy = Math.floor(sampleY / quant) * quant;

          const n1 = fbm(qx * scaleX - drift, qy * scaleY + drift * 0.16);
          const fringe = hash2D(c + shimmerStep, r) * 0.075;

          const rawDensity = (n1 * 1.15 - 0.22 + fringe) * envelope + coreBoost * fadeAll;
          if (rawDensity <= 0.04) continue;

          const bayer = bayerRow[c & 3];
          if (rawDensity <= bayer) continue;

          const x = c * px;
          const y = r * px;
          const excess = rawDensity - bayer;

          // Continuous color-tier softening over the title (transitions organically from ember -> subtle mist with zero hard edge)
          const titleColorQuiet = (1 - titleOpen) * (1 - gather);
          const crestThreshold = 0.33 + titleColorQuiet * 0.5;
          const bodyThreshold = 0.16 + titleColorQuiet * 0.34;

          if (excess > crestThreshold && (n1 > 0.53 || coreBoost > 0.32)) {
            crestRects.push(x, y);
          } else if (excess > bodyThreshold || coreBoost > 0.18) {
            bodyRects.push(x, y);
          } else {
            mistRects.push(x, y);
          }
        }
      }

      // Ensure the final converging pinpoint remains a crisp single vermilion pixel right before dissolving
      if (gather > 0.45 && fadeAll > 0.06) {
        const fc = Math.round(focusX * cols);
        const fr = Math.round(focusY * rows);
        crestRects.push(fc * px, fr * px);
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
      const dt = Math.min(0.1, (now - lastFrameTime) / 1000);
      lastFrameTime = now;

      // Smoothly damp scroll progress so pixel convergence glides fluidly
      const scrollDiff = Math.abs(scrollTarget - scrollCurrent);
      let needsDraw = false;

      if (scrollDiff > 0.0008) {
        scrollCurrent = lerp(scrollCurrent, scrollTarget, Math.min(1, dt * 10));
        needsDraw = true;
      } else if (scrollDiff > 0) {
        scrollCurrent = scrollTarget;
        needsDraw = true;
      }

      if (!document.hidden && scrollCurrent < 0.995 && now - lastAmbientTick >= AMBIENT_INTERVAL_MS) {
        const ambientDt = Math.min(0.25, (now - lastAmbientTick) / 1000);
        lastAmbientTick = now;
        drift += ambientDt * 0.14;
        needsDraw = true;
      }

      if (needsDraw && !document.hidden) {
        draw();
      }

      rafId = requestAnimationFrame(tick);
    };

    const onReducedMotionChange = () => {
      reducedMotion = reducedMotionQuery.matches;
      if (reducedMotion && rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
        scrollCurrent = scrollTarget;
        draw();
      } else if (!reducedMotion && !rafId) {
        lastFrameTime = performance.now();
        lastAmbientTick = lastFrameTime;
        rafId = requestAnimationFrame(tick);
      }
    };

    const onScroll = () => {
      updateScrollTarget();
      if (reducedMotion) {
        scrollCurrent = scrollTarget;
        draw();
      }
    };

    triggerRedrawRef.current = draw;
    resize();

    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    reducedMotionQuery.addEventListener('change', onReducedMotionChange);

    if (!reducedMotion) {
      lastFrameTime = performance.now();
      lastAmbientTick = lastFrameTime;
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
      className="fixed inset-0 z-0 pointer-events-none select-none print:hidden"
    />
  );
}
