'use client';

import { useEffect, useState } from 'react';

// Four subtle 3x3 pixel-dither states that echo the Hero sky motif without visual noise
const FRAMES: number[][] = [
  [1, 0, 2, 0, 2, 1, 2, 1, 0],
  [2, 1, 0, 1, 2, 0, 0, 2, 1],
  [0, 2, 1, 2, 1, 0, 1, 0, 2],
  [1, 2, 0, 0, 2, 1, 2, 0, 1],
];

/**
 * Tiny 9x9px stepped pixel-dither accent placed beside section eyebrows
 * (Selected DevOps work, My story, Get in touch) to tie the Hero sky motif across the page.
 */
export function DitherMark({ seed = 0 }: { seed?: number }) {
  const [frameIndex, setFrameIndex] = useState(seed % FRAMES.length);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const timer = window.setInterval(() => {
      if (!document.hidden) {
        setFrameIndex((prev) => (prev + 1) % FRAMES.length);
      }
    }, 950);

    return () => window.clearInterval(timer);
  }, []);

  const cells = FRAMES[frameIndex];

  return (
    <svg
      width="9"
      height="9"
      viewBox="0 0 9 9"
      aria-hidden="true"
      className="inline-block shrink-0 align-middle"
    >
      {cells.map((tier, idx) => {
        if (tier === 0) return null;
        const x = (idx % 3) * 3;
        const y = Math.floor(idx / 3) * 3;
        return (
          <rect
            key={idx}
            x={x}
            y={y}
            width="2.5"
            height="2.5"
            fill={tier === 2 ? 'var(--accent)' : 'var(--muted)'}
            fillOpacity={tier === 2 ? 0.85 : 0.45}
          />
        );
      })}
    </svg>
  );
}
