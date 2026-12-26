'use client';

import { useEffect, useRef } from 'react';
import { useTheme } from 'next-themes';

type Vec3 = [number, number, number];

type CubeSpec = {
  halfSize: number;
  center: Vec3;
  rx: number;
  ry: number;
  rz: number;
  accentWeight: number;
};

type Keyframe = {
  p: number;
  cx: number;
  cy: number;
  scale: number;
  orbitSpread: number;
  darkOpacity: number;
  lightOpacity: number;
  accentScale: number;
};

// Minimalist geometric ASCII density ramp (avoids noisy random letters)
const GLYPHS = [' ', '·', ':', '-', '=', '+', '*', '#'] as const;

// Desktop scroll choreography across Hero -> Work -> About -> Contact
const DESKTOP_KEYFRAMES: Keyframe[] = [
  { p: 0.0, cx: 0.76, cy: 0.28, scale: 0.9, orbitSpread: 0.86, darkOpacity: 0.58, lightOpacity: 0.3, accentScale: 1.0 },
  { p: 0.14, cx: 0.86, cy: 0.4, scale: 0.74, orbitSpread: 0.96, darkOpacity: 0.13, lightOpacity: 0.07, accentScale: 0.22 },
  { p: 0.38, cx: 0.91, cy: 0.48, scale: 0.66, orbitSpread: 1.06, darkOpacity: 0.1, lightOpacity: 0.055, accentScale: 0.18 },
  { p: 0.68, cx: 0.08, cy: 0.52, scale: 0.66, orbitSpread: 1.04, darkOpacity: 0.1, lightOpacity: 0.055, accentScale: 0.18 },
  { p: 0.88, cx: 0.7, cy: 0.5, scale: 0.78, orbitSpread: 0.94, darkOpacity: 0.24, lightOpacity: 0.13, accentScale: 0.65 },
  { p: 1.0, cx: 0.77, cy: 0.48, scale: 0.84, orbitSpread: 0.88, darkOpacity: 0.34, lightOpacity: 0.19, accentScale: 0.85 },
];

// Mobile stays localized in the empty upper band of the hero and fades out on scroll
const MOBILE_KEYFRAMES: Keyframe[] = [
  { p: 0.0, cx: 0.52, cy: 0.22, scale: 0.68, orbitSpread: 0.84, darkOpacity: 0.48, lightOpacity: 0.25, accentScale: 0.95 },
  { p: 0.16, cx: 0.52, cy: 0.18, scale: 0.58, orbitSpread: 0.9, darkOpacity: 0.14, lightOpacity: 0.07, accentScale: 0.25 },
  { p: 0.26, cx: 0.52, cy: 0.15, scale: 0.52, orbitSpread: 0.95, darkOpacity: 0.0, lightOpacity: 0.0, accentScale: 0.0 },
  { p: 1.0, cx: 0.52, cy: 0.15, scale: 0.52, orbitSpread: 0.95, darkOpacity: 0.0, lightOpacity: 0.0, accentScale: 0.0 },
];

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

function sampleKeyframes(frames: Keyframe[], p: number): Keyframe {
  const clamped = Math.max(0, Math.min(1, p));
  for (let i = 0; i < frames.length - 1; i++) {
    const a = frames[i];
    const b = frames[i + 1];
    if (clamped >= a.p && clamped <= b.p) {
      const span = b.p - a.p || 1;
      const t = smoothstep((clamped - a.p) / span);
      return {
        p: clamped,
        cx: lerp(a.cx, b.cx, t),
        cy: lerp(a.cy, b.cy, t),
        scale: lerp(a.scale, b.scale, t),
        orbitSpread: lerp(a.orbitSpread, b.orbitSpread, t),
        darkOpacity: lerp(a.darkOpacity, b.darkOpacity, t),
        lightOpacity: lerp(a.lightOpacity, b.lightOpacity, t),
        accentScale: lerp(a.accentScale, b.accentScale, t),
      };
    }
  }
  return frames[frames.length - 1];
}

// Builds a 3x3 rotation matrix (Rz * Ry * Rx) as a flat 9-number tuple
function makeRotation(rx: number, ry: number, rz: number): number[] {
  const cx = Math.cos(rx);
  const sx = Math.sin(rx);
  const cy = Math.cos(ry);
  const sy = Math.sin(ry);
  const cz = Math.cos(rz);
  const sz = Math.sin(rz);

  return [
    cz * cy, cz * sy * sx - sz * cx, cz * sy * cx + sz * sx,
    sz * cy, sz * sy * sx + cz * cx, sz * sy * cx - cz * sx,
    -sy, cy * sx, cy * cx,
  ];
}

// Multiply transpose(M) * v (inverse rotation for orthonormal M)
function mulMatT(m: number[], x: number, y: number, z: number): Vec3 {
  return [
    m[0] * x + m[3] * y + m[6] * z,
    m[1] * x + m[4] * y + m[7] * z,
    m[2] * x + m[5] * y + m[8] * z,
  ];
}

// Multiply M * v (forward rotation)
function mulMat(m: number[], x: number, y: number, z: number): Vec3 {
  return [
    m[0] * x + m[1] * y + m[2] * z,
    m[3] * x + m[4] * y + m[5] * z,
    m[6] * x + m[7] * y + m[8] * z,
  ];
}

// Analytical ray-AABB intersection in cube local space [-h, h]^3
function intersectBox(
  ox: number,
  oy: number,
  oz: number,
  dx: number,
  dy: number,
  dz: number,
  h: number
): { t: number; nx: number; ny: number; nz: number; edge: number } | null {
  let tMin = -Infinity;
  let tMax = Infinity;
  let hitAxis = -1;
  let hitSign = 1;

  // X slab
  if (Math.abs(dx) < 1e-6) {
    if (ox < -h || ox > h) return null;
  } else {
    const inv = 1 / dx;
    let t1 = (-h - ox) * inv;
    let t2 = (h - ox) * inv;
    let sign = -1;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
      sign = 1;
    }
    if (t1 > tMin) {
      tMin = t1;
      hitAxis = 0;
      hitSign = sign;
    }
    if (t2 < tMax) tMax = t2;
    if (tMin > tMax) return null;
  }

  // Y slab
  if (Math.abs(dy) < 1e-6) {
    if (oy < -h || oy > h) return null;
  } else {
    const inv = 1 / dy;
    let t1 = (-h - oy) * inv;
    let t2 = (h - oy) * inv;
    let sign = -1;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
      sign = 1;
    }
    if (t1 > tMin) {
      tMin = t1;
      hitAxis = 1;
      hitSign = sign;
    }
    if (t2 < tMax) tMax = t2;
    if (tMin > tMax) return null;
  }

  // Z slab
  if (Math.abs(dz) < 1e-6) {
    if (oz < -h || oz > h) return null;
  } else {
    const inv = 1 / dz;
    let t1 = (-h - oz) * inv;
    let t2 = (h - oz) * inv;
    let sign = -1;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
      sign = 1;
    }
    if (t1 > tMin) {
      tMin = t1;
      hitAxis = 2;
      hitSign = sign;
    }
    if (t2 < tMax) tMax = t2;
    if (tMin > tMax) return null;
  }

  if (tMin <= 0.05) return null;

  const px = ox + dx * tMin;
  const py = oy + dy * tMin;
  const pz = oz + dz * tMin;

  let nx = 0;
  let ny = 0;
  let nz = 0;
  let u = 0;
  let v = 0;

  if (hitAxis === 0) {
    nx = hitSign;
    u = Math.abs(py) / h;
    v = Math.abs(pz) / h;
  } else if (hitAxis === 1) {
    ny = hitSign;
    u = Math.abs(px) / h;
    v = Math.abs(pz) / h;
  } else {
    nz = hitSign;
    u = Math.abs(px) / h;
    v = Math.abs(py) / h;
  }

  const edge = Math.max(u, v);
  return { t: tMin, nx, ny, nz, edge };
}

export function AsciiCubesBackground() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const repaintStaticRef = useRef<(() => void) | null>(null);
  const { resolvedTheme } = useTheme();
  const isLightRef = useRef(false);

  useEffect(() => {
    isLightRef.current = resolvedTheme === 'light';
    repaintStaticRef.current?.();
  }, [resolvedTheme]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reducedMotion = reducedMotionQuery.matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    // Smoothly damped runtime state
    let scrollTarget = 0;
    let scrollCurrent = 0;
    let pointerTargetX = 0;
    let pointerTargetY = 0;
    let pointerX = 0;
    let pointerY = 0;
    let themeBlend = isLightRef.current ? 1 : 0; // 0 = dark, 1 = light

    const updateScrollTarget = () => {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      scrollTarget = Math.max(0, Math.min(1, window.scrollY / maxScroll));
    };

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      updateScrollTarget();
    };

    resize();
    scrollCurrent = scrollTarget;

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      pointerTargetX = (event.clientX / Math.max(1, width)) * 2 - 1;
      pointerTargetY = (event.clientY / Math.max(1, height)) * 2 - 1;
    };

    const onReducedMotionChange = () => {
      reducedMotion = reducedMotionQuery.matches;
      if (reducedMotion) {
        renderFrame(0, 0);
      } else if (!rafId && !document.hidden) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(loop);
      }
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else if (!reducedMotion && !rafId) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(loop);
      }
    };

    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('scroll', updateScrollTarget, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('visibilitychange', onVisibilityChange);
    reducedMotionQuery.addEventListener('change', onReducedMotionChange);

    // Pre-allocated Z-buffer for cell-level depth sorting across overlapping cubes
    let zBuf = new Float32Array(0);
    let glyphBuf = new Int8Array(0);
    let alphaBuf = new Float32Array(0);
    let accentBuf = new Float32Array(0);

    const renderFrame = (elapsed: number, dt: number) => {
      // Smoothly interpolate theme & scroll/pointer physics
      const targetLight = isLightRef.current ? 1 : 0;
      const blendRate = dt > 0 ? Math.min(1, dt * 6.5) : 1;
      themeBlend = lerp(themeBlend, targetLight, blendRate);

      const damp = dt > 0 ? Math.min(1, dt * 5.5) : 1;
      scrollCurrent = lerp(scrollCurrent, scrollTarget, damp);
      pointerX = lerp(pointerX, pointerTargetX, dt > 0 ? Math.min(1, dt * 4.0) : 1);
      pointerY = lerp(pointerY, pointerTargetY, dt > 0 ? Math.min(1, dt * 4.0) : 1);

      const isMobile = width < 768;
      const frame = sampleKeyframes(isMobile ? MOBILE_KEYFRAMES : DESKTOP_KEYFRAMES, scrollCurrent);
      const baseOpacity = lerp(frame.darkOpacity, frame.lightOpacity, themeBlend);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      if (baseOpacity <= 0.004) return;

      // Crisp monospace cell metrics
      const fontSize = isMobile ? 10.5 : 12;
      const cellW = isMobile ? 7.4 : 9.4;
      const cellH = isMobile ? 11.4 : 14.2;
      const cols = Math.ceil(width / cellW);
      const rows = Math.ceil(height / cellH);
      const totalCells = cols * rows;

      if (zBuf.length !== totalCells) {
        zBuf = new Float32Array(totalCells);
        glyphBuf = new Int8Array(totalCells);
        alphaBuf = new Float32Array(totalCells);
        accentBuf = new Float32Array(totalCells);
      }

      // Compute camera and projection parameters
      const unitPx = Math.min(width, height) * (isMobile ? 0.34 : 0.35) * frame.scale;
      const camZ = 5.4;
      const fovScale = 3.2 * unitPx;
      const originX = width * frame.cx;
      const originY = height * frame.cy;

      // Scroll + idle + pointer angles
      const t = elapsed;
      const scrollSpin = scrollCurrent * Math.PI * 2.15;
      const tiltX = pointerY * 0.24;
      const tiltY = pointerX * 0.3;

      const spread = frame.orbitSpread;
      const cubes: CubeSpec[] = [
        // Primary hero cube (large architectural core)
        {
          halfSize: 0.72,
          center: [0, Math.sin(t * 0.55) * 0.05, 0],
          rx: 0.48 + t * 0.16 + scrollSpin * 0.45 + tiltX,
          ry: 0.62 + t * 0.24 + scrollSpin * 0.85 + tiltY,
          rz: 0.18 + Math.sin(t * 0.3) * 0.08,
          accentWeight: 1.0,
        },
        // Secondary orbiting pod
        {
          halfSize: 0.3,
          center: [
            Math.cos(t * 0.38 + scrollSpin * 0.6 + 0.6) * 1.24 * spread,
            Math.sin(t * 0.44 + 0.4) * 0.5 * spread - 0.16,
            Math.sin(t * 0.38 + scrollSpin * 0.6 + 0.6) * 1.0 * spread,
          ],
          rx: -0.35 + t * 0.34 - scrollSpin * 0.6 + tiltX * 1.2,
          ry: 0.9 - t * 0.28 + scrollSpin * 0.5 + tiltY * 1.2,
          rz: t * 0.15,
          accentWeight: 0.8,
        },
      ];

      // Add tertiary satellite cube on desktop for richer cluster balance
      if (!isMobile) {
        cubes.push({
          halfSize: 0.19,
          center: [
            Math.cos(t * 0.29 + scrollSpin * 0.5 + 3.65) * 1.42 * spread,
            Math.cos(t * 0.35 + 1.2) * 0.62 * spread + 0.18,
            Math.sin(t * 0.29 + scrollSpin * 0.5 + 3.65) * 1.1 * spread,
          ],
          rx: 0.8 - t * 0.42 + scrollSpin * 0.7,
          ry: -0.5 + t * 0.36,
          rz: -t * 0.22,
          accentWeight: 0.9,
        });
      }

      // Directional key light subtly follows the cursor
      const lx = -0.55 + pointerX * 0.38;
      const ly = -0.68 + pointerY * 0.32;
      const lz = 0.82;
      const lLen = Math.hypot(lx, ly, lz);
      const lightDir: Vec3 = [lx / lLen, ly / lLen, lz / lLen];

      // Track touched cells so we clear & draw ONLY bounding-box cells (ultra-fast)
      const dirtyIndices: number[] = [];

      for (let cIdx = 0; cIdx < cubes.length; cIdx++) {
        const cube = cubes[cIdx];
        const rot = makeRotation(cube.rx, cube.ry, cube.rz);

        // Bounding sphere projection for tight screen-space cell loop
        const boundR = cube.halfSize * 1.78;
        const relZ = camZ - cube.center[2];
        if (relZ <= boundR + 0.2) continue;

        const projX = originX + (cube.center[0] / relZ) * fovScale;
        const projY = originY + (cube.center[1] / relZ) * fovScale;
        const projR = (boundR / (relZ - boundR)) * fovScale;

        const minCol = Math.max(0, Math.floor((projX - projR) / cellW));
        const maxCol = Math.min(cols - 1, Math.ceil((projX + projR) / cellW));
        const minRow = Math.max(0, Math.floor((projY - projR) / cellH));
        const maxRow = Math.min(rows - 1, Math.ceil((projY + projR) / cellH));

        // Ray origin in cube local space: camPos(0,0,camZ) - cube.center
        const localOrigin = mulMatT(
          rot,
          -cube.center[0],
          -cube.center[1],
          camZ - cube.center[2]
        );

        for (let row = minRow; row <= maxRow; row++) {
          const sy = (row + 0.5) * cellH;
          const ryView = (sy - originY) / fovScale;

          for (let col = minCol; col <= maxCol; col++) {
            const sx = (col + 0.5) * cellW;
            const rxView = (sx - originX) / fovScale;

            // Normalized perspective ray in world space (looking along -Z)
            const invLen = 1 / Math.hypot(rxView, ryView, 1);
            const rdx = rxView * invLen;
            const rdy = ryView * invLen;
            const rdz = -invLen;

            const localDir = mulMatT(rot, rdx, rdy, rdz);
            const hit = intersectBox(
              localOrigin[0],
              localOrigin[1],
              localOrigin[2],
              localDir[0],
              localDir[1],
              localDir[2],
              cube.halfSize
            );
            if (!hit) continue;

            const idx = row * cols + col;
            if (zBuf[idx] > 0 && hit.t >= zBuf[idx]) continue;

            if (zBuf[idx] === 0) {
              dirtyIndices.push(idx);
            }
            zBuf[idx] = hit.t;

            // Rotate normal back to world space for directional + Fresnel lighting
            const worldN = mulMat(rot, hit.nx, hit.ny, hit.nz);
            const diff = Math.max(0, worldN[0] * lightDir[0] + worldN[1] * lightDir[1] + worldN[2] * lightDir[2]);

            // Subtle crisp bevel/edge emphasis so cubes read cleanly even at low opacity
            const isEdge = hit.edge > 0.875;
            const edgeBoost = isEdge ? 0.34 : 0;

            // Depth attenuation so farther orbiting cubes recede gracefully
            const depthFade = Math.max(0.45, Math.min(1.05, 1.18 - (hit.t - 3.6) * 0.14));
            const lum = Math.min(1, (0.14 + diff * 0.72 + edgeBoost) * depthFade);

            const glyphIdx = Math.max(1, Math.min(GLYPHS.length - 1, Math.round(lum * (GLYPHS.length - 1))));
            glyphBuf[idx] = glyphIdx;

            // Edge highlights stay slightly crisper than flat faces
            const cellAlpha = baseOpacity * (isEdge ? 1.22 : 0.32 + diff * 0.68) * depthFade;
            alphaBuf[idx] = Math.min(0.92, cellAlpha);

            // Signal-orange (#FF3D00) accent strictly on the brightest lit edges, scaled down mid-scroll
            const edgeHot =
              isEdge && diff > 0.52
                ? Math.min(1, (diff - 0.52) * 2.2) * cube.accentWeight * frame.accentScale
                : 0;
            accentBuf[idx] = edgeHot;
          }
        }
      }

      if (dirtyIndices.length === 0) return;

      // Theme-interpolated monochrome ink + signal-orange accent
      const inkR = Math.round(lerp(237, 24, themeBlend));
      const inkG = Math.round(lerp(237, 24, themeBlend));
      const inkB = Math.round(lerp(232, 22, themeBlend));

      const accR = Math.round(lerp(255, 226, themeBlend));
      const accG = Math.round(lerp(61, 52, themeBlend));
      const accB = 0;

      ctx.font = `500 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      for (let i = 0; i < dirtyIndices.length; i++) {
        const idx = dirtyIndices[i];
        const gIdx = glyphBuf[idx];
        const alpha = alphaBuf[idx];
        const hot = accentBuf[idx];

        const row = Math.floor(idx / cols);
        const col = idx - row * cols;

        const r = Math.round(lerp(inkR, accR, hot));
        const g = Math.round(lerp(inkG, accG, hot));
        const b = Math.round(lerp(inkB, accB, hot));
        const finalAlpha = Math.min(0.95, alpha + hot * baseOpacity * 0.55);

        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${finalAlpha.toFixed(3)})`;
        ctx.fillText(GLYPHS[gIdx], (col + 0.5) * cellW, (row + 0.5) * cellH);

        // Reset Z-buffer slot for next frame
        zBuf[idx] = 0;
      }
    };

    let rafId = 0;
    let startTime = performance.now();
    let lastTime = startTime;

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const elapsed = (now - startTime) / 1000;
      renderFrame(elapsed, dt);
      rafId = requestAnimationFrame(loop);
    };

    repaintStaticRef.current = () => {
      if (reducedMotion) {
        renderFrame(0.4, 0);
      }
    };

    if (reducedMotion) {
      // Static calm architectural frame when reduced motion is requested
      renderFrame(0.4, 0);
    } else {
      startTime = performance.now();
      lastTime = startTime;
      rafId = requestAnimationFrame(loop);
    }

    return () => {
      repaintStaticRef.current = null;
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('scroll', updateScrollTarget);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('visibilitychange', onVisibilityChange);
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
