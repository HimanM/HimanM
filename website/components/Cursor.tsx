'use client';

import { useEffect, useState } from 'react';
import { motion, useMotionValue, useSpring } from 'motion/react';

const ACTIVE_CLASS = 'custom-cursor-active';

export function Cursor() {
  const [visible, setVisible] = useState(false);
  const [hoverText, setHoverText] = useState('Guest');

  const rawX = useMotionValue(-100);
  const rawY = useMotionValue(-100);
  const springX = useSpring(rawX, { stiffness: 650, damping: 36, mass: 0.35 });
  const springY = useSpring(rawY, { stiffness: 650, damping: 36, mass: 0.35 });

  useEffect(() => {
    const desktopFineQuery = window.matchMedia('(min-width: 768px) and (hover: hover) and (pointer: fine)');
    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

    let isActive = false;

    const canUseCustomCursor = () => desktopFineQuery.matches && !reducedMotionQuery.matches;

    const deactivate = () => {
      if (isActive) {
        isActive = false;
        setVisible(false);
      }
      document.documentElement.classList.remove(ACTIVE_CLASS);
      document.body.classList.remove('is-hovering');
      setHoverText('Guest');
    };

    const activateAt = (x: number, y: number) => {
      if (!canUseCustomCursor()) {
        deactivate();
        return;
      }
      if (!isActive) {
        // Snap immediately on first appearance so the cursor doesn't fly in from offscreen.
        rawX.jump(x);
        rawY.jump(y);
        springX.jump(x);
        springY.jump(y);
        isActive = true;
        setVisible(true);
        document.documentElement.classList.add(ACTIVE_CLASS);
      } else {
        rawX.set(x);
        rawY.set(y);
      }
    };

    const updateHoverState = (target: EventTarget | null) => {
      if (!isActive || !(target instanceof Element)) return;
      const clickable = target.closest('a, button, [data-cursor], .pcard:not(.pcard--wip)');
      if (clickable) {
        document.body.classList.add('is-hovering');
        const text = clickable.getAttribute('data-cursor');
        setHoverText(text === 'hi' ? 'Say hi! 👋' : 'Guest');
      } else {
        document.body.classList.remove('is-hovering');
        setHoverText('Guest');
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') {
        deactivate();
        return;
      }
      activateAt(e.clientX, e.clientY);
      updateHoverState(e.target);
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') {
        deactivate();
      }
    };

    const onMouseOut = (e: MouseEvent) => {
      if (!e.relatedTarget) {
        deactivate();
      }
    };

    const onMediaChange = () => {
      if (!canUseCustomCursor()) {
        deactivate();
      }
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        deactivate();
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('mouseout', onMouseOut);
    window.addEventListener('blur', deactivate);
    document.addEventListener('visibilitychange', onVisibilityChange);
    desktopFineQuery.addEventListener('change', onMediaChange);
    reducedMotionQuery.addEventListener('change', onMediaChange);

    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('mouseout', onMouseOut);
      window.removeEventListener('blur', deactivate);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      desktopFineQuery.removeEventListener('change', onMediaChange);
      reducedMotionQuery.removeEventListener('change', onMediaChange);
      deactivate();
    };
  }, [rawX, rawY, springX, springY]);

  if (!visible) return null;

  return (
    <motion.div
      className="custom-cursor fixed top-0 left-0 pointer-events-none z-[9999] will-change-transform"
      style={{ x: springX, y: springY }}
      aria-hidden="true"
    >
      <div className="cursor-arrow absolute top-0 left-0 w-[22px] h-[26px] drop-shadow-md transition-transform duration-200">
        <svg width="22" height="26" viewBox="0 0 22 26" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M2 2L2 21L6.8 16.2L10.4 24L13.4 22.6L9.8 14.8L17 14.8L2 2Z" fill="white" stroke="#0C0C0B" strokeWidth="1.4" strokeLinejoin="round" strokeLinecap="round" />
        </svg>
      </div>
      <div className="cursor-label absolute top-[18px] left-[16px] bg-[#1A1A19] text-[#EDEDE8] font-inter text-[11px] font-semibold tracking-wide px-2.5 py-1 rounded-full whitespace-nowrap flex items-center gap-[5px] shadow-lg border border-white/10 transition-colors duration-250">
        <span className="cursor-label-dot w-1.5 h-1.5 rounded-full bg-[#FF3D00] shrink-0" />
        <span className="transition-opacity duration-150">{hoverText}</span>
      </div>
    </motion.div>
  );
}
