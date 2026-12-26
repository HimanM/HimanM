'use client';

import { type RefObject, useEffect, useRef } from 'react';
import { useTheme } from 'next-themes';

// Classic 4x4 ordered Bayer matrix normalized to [0, 1)
const BAYER_4X4 = [
  [0 / 16, 8 / 16, 2 / 16, 10 / 16],
  [12 / 16, 4 / 16, 14 / 16, 6 / 16],
  [3 / 16, 11 / 16, 1 / 16, 9 / 16],
  [15 / 16, 7 / 16, 13 / 16, 5 / 16],
];

type PixelTier = 0 | 1 | 2; // 0 = mist, 1 = ember body, 2 = vermilion crest

interface SkyPixel {
  homeX: number;
  homeY: number;
  tier: PixelTier;
  /** Stagger start [0..1] so pixels peel off organically rather than all at once */
  delay: number;
  /** Slight organic perpendicular arc curvature during flight into the 'i' dot */
  arcOffset: number;
  /** Gentle ambient shimmer phase */
  phase: number;
  /** Horizontal wind drift amplitude (in grid cells) while at rest */
  driftAmp: number;
  /** Gentle vertical buoyancy amplitude (in grid cells) while at rest */
  bobAmp: number;
  /** Per-pixel ambient breeze speed multiplier */
  speed: number;
}

interface DitherCloudSkyProps {
  targetAnchorRef?: RefObject<HTMLSpanElement | null>;
  targetDotRef?: RefObject<HTMLSpanElement | null>;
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

function easeInOutCubic(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * Minimal, calm Hero pixel-dither sky mapped to HimanM's obsidian/warm-paper + vermilion (#FF3D00) palette.
 * - At rest (y = 0): sparse, airy Bayer-dithered pixel clusters across the upper Hero sky with a lively stepped breeze,
 *   gradually fading to completely clean negative space across the bottom ~15% of the landing screen.
 * - On scroll: every pixel peels smoothly out of the sky along a quantized grid path and accumulates directly
 *   onto the top dot (tittle) of the 'i' in "Himan", lighting up the 'i' dot in vermilion (#FF3D00) as they land.
 */
export function DitherCloudSky({ targetAnchorRef, targetDotRef }: DitherCloudSkyProps) {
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
    let px = 5;
    let pixels: SkyPixel[] = [];

    let scrollTarget = 0;
    let scrollCurrent = 0;
    let ambientTime = 0;
    let lastFrameTime = performance.now();
    let lastAmbientDraw = performance.now();
    let rafId = 0;

    // Lively stepped pixel-art cadence at rest (~12 FPS), full 60 FPS while scrolling
    const AMBIENT_INTERVAL_MS = 85;

    const getTargetPoint = (): { x: number; y: number; dotRadius: number; visible: boolean } => {
      const anchor = targetAnchorRef?.current;
      if (anchor) {
        const rect = anchor.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          // Top dot (tittle) of Syne extrabold lowercase 'i' sits centered near the top 10% of its inline-block box
          const x = rect.left + rect.width * 0.5;
          const y = rect.top + rect.height * 0.1;
          const dotRadius = Math.max(4, rect.width * 0.24);
          const visible = rect.bottom > -40 && rect.top < height + 40;
          return { x, y, dotRadius, visible };
        }
      }
      // Safe fallback before hydration/layout settles
      return {
        x: width < 768 ? width * 0.25 : width * 0.21,
        y: height * 0.49 - window.scrollY,
        dotRadius: 8,
        visible: true,
      };
    };

    const buildPixelField = () => {
      const isMobile = width < 768;
      px = isMobile ? 4 : 5;
      // Use a slightly airier cell stride so pixels breathe cleanly with zero visual clutter
      const stride = isMobile ? 8 : 10;
      const cols = Math.ceil(width / stride);
      const rows = Math.ceil(height / stride);
      const nextPixels: SkyPixel[] = [];

      const scaleX = isMobile ? 0.068 : 0.048;
      const scaleY = isMobile ? 0.088 : 0.068;

      for (let r = 0; r < rows; r++) {
        const ny = (r + 0.5) / rows;
        // Fade cleanly to zero across the bottom ~15-22% of the landing screen (keeps bio & status pills completely clear)
        const bottomFade = 1 - smoothstep(0.66, 0.85, ny);
        if (bottomFade <= 0.02) continue;

        // Clean breathing space behind top navbar links
        const navBreath = 0.08 + 0.92 * smoothstep(0.06, isMobile ? 0.16 : 0.18, ny);
        const bayerRow = BAYER_4X4[r & 3];

        for (let c = 0; c < cols; c++) {
          const nx = (c + 0.5) / cols;

          // Keep a calm, airy silhouette: soft upper-right & mid-sky cloud pockets, whisper-light near title
          const rightSweep = isMobile ? 0.65 + 0.35 * smoothstep(0.1, 0.9, nx) : 0.36 + 0.64 * smoothstep(0.16, 0.84, nx);
          const upperBias = 0.42 + 0.58 * (1 - smoothstep(0.28, 0.82, ny));

          // Continuous radial softening around the headline ("Himan Manduja") — no hard box seam
          const titleDx = (nx - (isMobile ? 0.42 : 0.29)) * 1.15;
          const titleDy = (ny - 0.62) * 1.35;
          const titleDist = Math.hypot(titleDx, titleDy);
          const titleOpen = smoothstep(0.14, 0.54, titleDist);
          const titleAttenuation = lerp(0.28, 1.0, titleOpen);

          // Quiet the vertical SCROLL indicator on desktop
          const scrollRailQuiet = isMobile
            ? 1
            : 1 - 0.82 * smoothstep(0.89, 0.96, nx) * smoothstep(0.08, 0.46, ny);

          const envelope = navBreath * bottomFade * rightSweep * upperBias * titleAttenuation * scrollRailQuiet;
          if (envelope <= 0.05) continue;

          // Quantized fBM cloud pockets with intentionally higher threshold for minimal, uncluttered elegance
          const qx = Math.floor(c / 2) * 2;
          const qy = Math.floor(r / 2) * 2;
          const n = fbm(qx * scaleX + 1.4, qy * scaleY + 0.7);
          const jitter = hash2D(c * 13 + 7, r * 19 + 3) * 0.08;

          const density = (n * 1.06 - 0.34 + jitter) * envelope;
          if (density <= 0.06) continue;

          const bayer = bayerRow[c & 3];
          if (density <= bayer) continue;

          const excess = density - bayer;

          // Extra sparseness check so the landing screen stays minimal and refined
          const keepRand = hash2D(c * 31 + 5, r * 37 + 11);
          if (excess < 0.09 && keepRand > 0.58) continue;

          let tier: PixelTier = 0;
          const titleColorQuiet = 1 - titleOpen;
          if (excess > 0.24 + titleColorQuiet * 0.35 && n > 0.56) {
            tier = 2;
          } else if (excess > 0.12 + titleColorQuiet * 0.24) {
            tier = 1;
          }

          const homeX = Math.round((c * stride + (stride - px) * 0.5) / px) * px;
          const homeY = Math.round((r * stride + (stride - px) * 0.5) / px) * px;

          // Organic stagger: farther pixels launch first with slight per-pixel variance so the stream feels fluid
          const distFactor = Math.min(1, Math.hypot(nx - 0.22, ny - 0.5) / 1.1);
          const delayRand = hash2D(c * 7 + 1, r * 11 + 2);
          const delay = Math.max(0, Math.min(1, (1 - distFactor) * 0.42 + delayRand * 0.58));

          const arcSign = hash2D(c * 23, r * 29) > 0.5 ? 1 : -1;
          const arcOffset = arcSign * (18 + hash2D(c * 41, r * 43) * 52);

          nextPixels.push({
            homeX,
            homeY,
            tier,
            delay,
            arcOffset,
            phase: hash2D(c * 53, r * 59) * Math.PI * 2,
            driftAmp: (tier === 0 ? 2.4 : 1.7) + hash2D(c * 61, r * 67) * 1.4,
            bobAmp: 0.65 + hash2D(c * 71, r * 73) * 0.85,
            speed: 0.75 + hash2D(c * 79, r * 83) * 0.75,
          });
        }
      }

      pixels = nextPixels;
    };

    const updateScrollTarget = () => {
      // Complete collection onto the 'i' dot while "Himan" is still prominently in view in the upper half of the screen
      const collectSpan = Math.max(220, Math.min(340, window.innerHeight * 0.38));
      scrollTarget = Math.max(0, Math.min(1, window.scrollY / collectSpan));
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
      buildPixelField();
      updateScrollTarget();
      scrollCurrent = scrollTarget;
      draw();
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);

      const target = getTargetPoint();

      // Charge the 'i' dot vermilion (#FF3D00) smoothly as the pixels arrive and accumulate onto it
      const dotCharge = reducedMotion ? 0 : smoothstep(0.28, 0.86, scrollCurrent);
      if (targetDotRef?.current) {
        targetDotRef.current.style.opacity = dotCharge.toFixed(3);
      }

      // Once all pixels are fully absorbed into the lit vermilion 'i' dot (or Hero scrolled past), clear canvas cleanly
      if (!target.visible && scrollCurrent > 0.9) return;
      if (scrollCurrent >= 0.995) return;

      const isLight = isLightRef.current;

      // Theme-calibrated palette (#0C0C0B / #F0EDE5 + #FF3D00 vermilion)
      const mistColor = isLight ? 'rgba(91, 90, 87, 0.24)' : 'rgba(237, 237, 232, 0.16)';
      const bodyColor = isLight ? 'rgba(230, 62, 14, 0.36)' : 'rgba(196, 56, 14, 0.44)';
      const crestColor = isLight ? 'rgba(255, 61, 0, 0.82)' : 'rgba(255, 61, 0, 0.88)';

      const mistRects: number[] = [];
      const bodyRects: number[] = [];
      const crestRects: number[] = [];

      const shimmerTick = Math.floor(ambientTime * 6.5);

      for (let i = 0; i < pixels.length; i++) {
        const p = pixels[i];

        // Individual pixel convergence progress [0..1]
        const startT = p.delay * 0.26;
        const endT = Math.min(0.98, 0.62 + p.delay * 0.36);
        const rawT = scrollCurrent <= 0.001 ? 0 : (scrollCurrent - startT) / Math.max(0.08, endT - startT);
        const t = easeInOutCubic(rawT);

        // Once a pixel has landed inside the lit vermilion 'i' dot, absorb it cleanly so it merges into the dot
        if (t >= 0.985 && dotCharge > 0.72) continue;

        // Lively stepped shimmer at rest (keeps sparse pixel field organically alive)
        const shimmerWave = Math.sin(p.phase + shimmerTick * 0.52);
        if (scrollCurrent < 0.04 && p.tier === 0 && shimmerWave < -0.62) continue;

        // Lively stepped breeze (horizontal glide + gentle vertical buoyancy) at rest, smoothly damped as flight begins
        const restWeight = 1 - Math.min(1, t * 2.2);
        const restDriftX =
          Math.round(Math.sin(ambientTime * 1.05 * p.speed + p.phase) * p.driftAmp * restWeight) * px;
        const restDriftY =
          Math.round(Math.cos(ambientTime * 0.78 * p.speed + p.phase * 1.3) * p.bobAmp * restWeight) * px;
        const startX = p.homeX + restDriftX;
        const startY = p.homeY + restDriftY;

        // Curved inward trajectory toward the live 'i' dot coordinates
        const dx = target.x - startX;
        const dy = target.y - startY;
        const dist = Math.max(1, Math.hypot(dx, dy));
        const perpX = -dy / dist;
        const perpY = dx / dist;
        const arc = Math.sin(t * Math.PI) * p.arcOffset * Math.min(1, dist / 260);

        const rawX = lerp(startX, target.x, t) + perpX * arc;
        const rawY = lerp(startY, target.y, t) + perpY * arc;

        // Keep pixel motion crisp on the pixel grid until right at the 'i' dot where it converges smoothly
        const snap = t > 0.78 ? 1 : px;
        const drawX = Math.round((rawX - px * 0.5) / snap) * snap;
        const drawY = Math.round((rawY - px * 0.5) / snap) * snap;

        // As pixels stream closer to the 'i' dot, they ignite into the vermilion #FF3D00 dot color
        if (p.tier === 2 || t > 0.58) {
          crestRects.push(drawX, drawY);
        } else if (p.tier === 1 || t > 0.28) {
          bodyRects.push(drawX, drawY);
        } else {
          mistRects.push(drawX, drawY);
        }
      }

      // Draw crisp vermilion pixel halo tightly hugging the 'i' dot right during peak accumulation
      if (scrollCurrent > 0.45 && scrollCurrent < 0.88 && target.visible) {
        const sparkStrength = Math.sin(smoothstep(0.45, 0.88, scrollCurrent) * Math.PI);
        const r = Math.max(px, Math.round(target.dotRadius * (1.15 - sparkStrength * 0.55)));
        const offsets = [
          [-r, 0],
          [r, 0],
          [0, -r],
          [0, r],
        ];
        for (let k = 0; k < offsets.length; k++) {
          if (sparkStrength > 0.35) {
            crestRects.push(
              Math.round(target.x + offsets[k][0] - px * 0.5),
              Math.round(target.y + offsets[k][1] - px * 0.5)
            );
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
      const dt = Math.min(0.1, (now - lastFrameTime) / 1000);
      lastFrameTime = now;

      const scrollDiff = Math.abs(scrollTarget - scrollCurrent);
      let needsDraw = false;

      if (scrollDiff > 0.0006) {
        scrollCurrent = lerp(scrollCurrent, scrollTarget, Math.min(1, dt * 11));
        needsDraw = true;
      } else if (scrollDiff > 0) {
        scrollCurrent = scrollTarget;
        needsDraw = true;
      }

      // While partially scrolled, keep redrawing if the anchor moves (e.g. momentum scrolling)
      if (!document.hidden && scrollCurrent < 0.995 && now - lastAmbientDraw >= AMBIENT_INTERVAL_MS) {
        const ambientDt = Math.min(0.25, (now - lastAmbientDraw) / 1000);
        lastAmbientDraw = now;
        ambientTime += ambientDt;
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
        scrollCurrent = 0;
        draw();
      } else if (!reducedMotion && !rafId) {
        lastFrameTime = performance.now();
        lastAmbientDraw = lastFrameTime;
        rafId = requestAnimationFrame(tick);
      }
    };

    const onScroll = () => {
      updateScrollTarget();
      if (reducedMotion) {
        draw();
      } else if (scrollCurrent > 0.001 && scrollCurrent < 0.995) {
        // Immediate redraw during scroll so the convergence tracks the moving 'i' dot frame-accurately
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
      lastAmbientDraw = lastFrameTime;
      rafId = requestAnimationFrame(tick);
    }

    return () => {
      triggerRedrawRef.current = null;
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('scroll', onScroll);
      reducedMotionQuery.removeEventListener('change', onReducedMotionChange);
    };
  }, [targetAnchorRef, targetDotRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none select-none print:hidden"
    />
  );
}
