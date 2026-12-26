'use client';

import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, animate, motion, useMotionValue, useTransform } from 'motion/react';
import { resumeData } from '@/data/resume';
import { withBasePath } from '@/lib/basePath';
import { ResumeDocument } from '@/components/ResumeDocument';
import { ResumePrintSheet } from '@/components/ResumePrintSheet';
import { DitherFooterHint } from '@/components/DitherFooterHint';

type ResumeModalContextValue = {
  isOpen: boolean;
  openResume: () => void;
  closeResume: () => void;
};

const ResumeModalContext = createContext<ResumeModalContextValue>({
  isOpen: false,
  openResume: () => {},
  closeResume: () => {},
});

export function useResumeModal() {
  return useContext(ResumeModalContext);
}

const MOBILE_SHEET_BREAKPOINT_PX = 768;
const DISMISS_DISTANCE_PX = 76;
const DISMISS_VELOCITY_PX_PER_MS = 0.35;
const DISMISS_FLICK_MIN_PX = 28;

export function ResumeModalProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [panelEl, setPanelEl] = useState<HTMLDivElement | null>(null);

  const headerRef = useRef<HTMLDivElement | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const isDismissingRef = useRef(false);

  const sheetY = useMotionValue(0);
  const backdropOpacity = useTransform(sheetY, [0, 320], [1, 0.25]);

  const openResume = useCallback(() => {
    isDismissingRef.current = false;
    sheetY.set(0);
    setIsOpen(true);
  }, [sheetY]);

  const closeResume = useCallback(() => {
    setIsOpen(false);
  }, []);

  // Automatically close the modal if the user navigates to another route.
  useEffect(() => {
    setIsOpen(false);
  }, [pathname]);

  // Lock page scroll, disable browser pull-to-refresh while open, and close on Escape.
  useEffect(() => {
    if (!isOpen) return;

    isDismissingRef.current = false;
    sheetY.set(0);

    const previousBodyOverflow = document.body.style.overflow;
    const previousBodyOverscroll = document.body.style.overscrollBehaviorY;
    const previousHtmlOverscroll = document.documentElement.style.overscrollBehaviorY;

    document.body.style.overflow = 'hidden';
    document.body.style.overscrollBehaviorY = 'none';
    document.documentElement.style.overscrollBehaviorY = 'none';
    document.body.classList.add('resume-modal-open');

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousBodyOverflow;
      document.body.style.overscrollBehaviorY = previousBodyOverscroll;
      document.documentElement.style.overscrollBehaviorY = previousHtmlOverscroll;
      document.body.classList.remove('resume-modal-open');
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, sheetY]);

  // Native-feeling mobile/touch swipe-down-to-close gesture:
  // - Works immediately when pulling down from the top grab handle / sticky action bar
  // - Also works when pulling downward from the resume body while scrolled to the top (scrollTop <= 2)
  useEffect(() => {
    if (!isOpen || !panelEl) return;

    let active = false;
    let lockedDrag = false;
    let startedInHeader = false;
    let startX = 0;
    let startY = 0;
    let lastY = 0;
    let lastTime = 0;
    let velocityY = 0;
    let activePointerId: number | null = null;

    const isTouchOrMobile = () =>
      window.innerWidth < MOBILE_SHEET_BREAKPOINT_PX || window.matchMedia('(pointer: coarse)').matches;

    const beginGesture = (clientX: number, clientY: number, target: EventTarget | null) => {
      if (!isTouchOrMobile() || isDismissingRef.current) return false;

      const el = target instanceof Element ? target : null;
      // Let taps on interactive controls inside the header work normally
      if (el?.closest('a, button')) return false;

      const panelRect = panelEl.getBoundingClientRect();
      const nearTopEdge = clientY - panelRect.top <= 72;
      startedInHeader = nearTopEdge || Boolean(headerRef.current && el && headerRef.current.contains(el));

      const scrollEl = scrollContainerRef.current;
      const atScrollTop = !scrollEl || scrollEl.scrollTop <= 2;

      if (!startedInHeader && !atScrollTop) return false;

      active = true;
      lockedDrag = false;
      startX = clientX;
      startY = clientY;
      lastY = clientY;
      lastTime = performance.now();
      velocityY = 0;
      return true;
    };

    const moveGesture = (clientX: number, clientY: number, preventDefault?: () => void) => {
      if (!active || isDismissingRef.current) return;

      const dx = clientX - startX;
      const dy = clientY - startY;

      // Always prevent default on the header zone immediately so Chrome/Safari never hijack for pull-to-refresh
      if (startedInHeader) {
        preventDefault?.();
      }

      if (!lockedDrag) {
        // Horizontal swipe -> let browser handle it
        if (Math.abs(dx) > Math.abs(dy) + 4 && !startedInHeader) {
          active = false;
          return;
        }

        // Upward scroll inside content body -> immediately yield to native smooth scroll
        if (!startedInHeader && dy < -2) {
          active = false;
          return;
        }

        // If started in content area, confirm we're still at the very top before locking pull-down
        if (!startedInHeader && scrollContainerRef.current && scrollContainerRef.current.scrollTop > 2) {
          active = false;
          return;
        }

        // Lock downward drag immediately on the first downward movement so event.cancelable stays true on mobile
        if (dy > 1 || (startedInHeader && Math.abs(dy) >= 2)) {
          lockedDrag = true;
          preventDefault?.();
        } else {
          return;
        }
      } else {
        preventDefault?.();
      }

      const now = performance.now();
      const dt = Math.max(1, now - lastTime);
      velocityY = (clientY - lastY) / dt;
      lastY = clientY;
      lastTime = now;

      // Gentle rubber-band damping if pulled slightly upward from the handle; 1:1 tracking downward
      const nextY = dy >= 0 ? dy : dy * 0.14;
      sheetY.set(nextY);
    };

    const finishGesture = (cancelled = false) => {
      if (!active) return;
      active = false;
      activePointerId = null;

      if (!lockedDrag) return;
      lockedDrag = false;

      const currentY = sheetY.get();
      const shouldDismiss =
        currentY >= DISMISS_DISTANCE_PX ||
        (!cancelled && velocityY >= DISMISS_VELOCITY_PX_PER_MS && currentY >= DISMISS_FLICK_MIN_PX);

      if (shouldDismiss) {
        isDismissingRef.current = true;
        animate(sheetY, window.innerHeight, {
          duration: 0.2,
          ease: [0.22, 1, 0.36, 1],
          onComplete: () => {
            setIsOpen(false);
          },
        });
      } else {
        animate(sheetY, 0, {
          type: 'spring',
          stiffness: 420,
          damping: 36,
        });
      }
    };

    const onTouchStart = (event: TouchEvent) => {
      if (event.touches.length !== 1) return;
      const touch = event.touches[0];
      beginGesture(touch.clientX, touch.clientY, event.target);
    };

    const onTouchMove = (event: TouchEvent) => {
      if (!active || event.touches.length !== 1) return;
      const touch = event.touches[0];
      moveGesture(touch.clientX, touch.clientY, () => {
        if (event.cancelable) event.preventDefault();
      });
    };

    const onTouchEnd = () => finishGesture(false);
    const onTouchCancel = () => finishGesture(true);

    // Pointer fallback on the top handle/header so touch-emulation & mouse dragging on mobile viewport work too
    const onPointerDown = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      if (event.button !== 0) return;
      if (!headerRef.current || !(event.target instanceof Node) || !headerRef.current.contains(event.target)) return;
      if (beginGesture(event.clientX, event.clientY, event.target)) {
        activePointerId = event.pointerId;
      }
    };

    const onPointerMove = (event: PointerEvent) => {
      if (activePointerId === null || event.pointerId !== activePointerId) return;
      moveGesture(event.clientX, event.clientY, () => event.preventDefault());
    };

    const onPointerUp = (event: PointerEvent) => {
      if (activePointerId === null || event.pointerId !== activePointerId) return;
      finishGesture(false);
    };

    const onPointerCancel = (event: PointerEvent) => {
      if (activePointerId === null || event.pointerId !== activePointerId) return;
      finishGesture(true);
    };

    panelEl.addEventListener('touchstart', onTouchStart, { passive: true });
    panelEl.addEventListener('touchmove', onTouchMove, { passive: false });
    panelEl.addEventListener('touchend', onTouchEnd, { passive: true });
    panelEl.addEventListener('touchcancel', onTouchCancel, { passive: true });
    panelEl.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerCancel);

    return () => {
      panelEl.removeEventListener('touchstart', onTouchStart);
      panelEl.removeEventListener('touchmove', onTouchMove);
      panelEl.removeEventListener('touchend', onTouchEnd);
      panelEl.removeEventListener('touchcancel', onTouchCancel);
      panelEl.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerCancel);
    };
  }, [isOpen, panelEl, sheetY]);

  const handlePrint = () => {
    if (typeof window !== 'undefined') {
      window.print();
    }
  };

  return (
    <ResumeModalContext.Provider value={{ isOpen, openResume, closeResume }}>
      {children}

      <AnimatePresence>
        {isOpen && (
          <motion.div
            key="resume-modal-backdrop"
            role="dialog"
            aria-modal="true"
            aria-label={`${resumeData.name} Resume`}
            className="no-print fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-5 md:p-8"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            onClick={(event) => {
              if (event.target === event.currentTarget) {
                closeResume();
              }
            }}
          >
            {/* Dimming Backdrop (dims smoothly during mobile swipe-down) */}
            <motion.div
              aria-hidden="true"
              className="fixed inset-0 bg-black/65 backdrop-blur-sm"
              style={{ opacity: backdropOpacity }}
              onClick={closeResume}
            />

            {/* Entrance / Exit Animation Wrapper */}
            <motion.div
              key="resume-modal-enter"
              className="relative z-10 w-full max-w-[920px] flex justify-center"
              initial={{ opacity: 0, y: 28, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.985 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            >
              <motion.div
                ref={setPanelEl}
                key="resume-modal-panel"
                className="resume-sheet relative w-full max-h-[92svh] sm:max-h-[90vh] rounded-t-2xl sm:rounded-2xl border border-border overflow-hidden flex flex-col will-change-transform"
                style={{ y: sheetY }}
              >
                {/* Mobile Swipe-Down Drag Zone (Handle + Action Bar) */}
                <div ref={headerRef} className="shrink-0 touch-none select-none sm:touch-auto">
                  {/* Mobile Bottom-Sheet Grab Handle */}
                  <div
                    className="flex justify-center pt-3.5 pb-2 bg-bg/90 sm:hidden cursor-grab active:cursor-grabbing"
                    aria-hidden="true"
                  >
                    <span className="h-1 w-11 rounded-full bg-border-hover" />
                  </div>

                  {/* Sticky Modal Action Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-8 py-3 border-b border-border bg-bg/90 backdrop-blur-md">
                    <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                      <span className="font-syne text-[13px] font-extrabold tracking-tight text-fg truncate">
                        <span className="sm:hidden">Resume</span>
                        <span className="hidden sm:inline">Curriculum Vitae</span>
                      </span>
                      <span className="text-border select-none" aria-hidden="true">|</span>
                      <Link
                        href="/resume"
                        onClick={closeResume}
                        className="inline-flex items-center gap-1 text-[10px] tracking-[0.12em] uppercase text-muted hover:text-accent transition-colors whitespace-nowrap"
                        data-cursor
                        title="Open standalone resume page"
                      >
                        Full page
                        <svg width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M2 10L10 2M10 2H4M10 2V8" />
                        </svg>
                      </Link>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handlePrint}
                        className="hidden sm:inline-flex items-center gap-1.5 bg-transparent border border-border rounded-full py-1.5 px-3.5 text-muted font-inter text-[10px] tracking-[0.09em] uppercase hover:bg-fg hover:text-bg hover:border-fg transition-all duration-300 cursor-pointer"
                        data-cursor
                        title="Print classic A4 resume"
                      >
                        <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M4 6V2h8v4M4 12H3a2 2 0 01-2-2V7a2 2 0 012-2h10a2 2 0 012 2v3a2 2 0 01-2 2h-1M4 9h8v5H4V9z" />
                        </svg>
                        Print
                      </button>

                      <a
                        href={withBasePath('/resume.pdf')}
                        download="Himan_Manduja_Resume.pdf"
                        className="cta-border inline-flex items-center gap-1.5 bg-fg text-bg border border-fg rounded-full py-1.5 px-3 sm:px-3.5 font-inter text-[10px] tracking-[0.09em] uppercase hover:bg-accent hover:border-accent hover:text-white transition-all duration-300"
                        data-cursor
                        title="Download classic 1-page PDF resume"
                      >
                        <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M8 2v9M4 8l4 4 4-4M2 14h12" />
                        </svg>
                        <span className="hidden sm:inline">Download</span>
                        <span>PDF</span>
                      </a>

                      <button
                        type="button"
                        onClick={closeResume}
                        aria-label="Close resume"
                        className="inline-flex items-center justify-center w-8 h-8 rounded-full border border-border text-muted hover:text-fg hover:border-border-hover transition-colors cursor-pointer"
                        data-cursor
                        title="Close (Esc)"
                      >
                        <svg width="13" height="13" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
                          <path d="M2 2l10 10M12 2L2 12" />
                        </svg>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Scrollable Native Resume Content */}
                <div
                  ref={scrollContainerRef}
                  className="overflow-y-auto overscroll-y-contain flex-1 pb-[env(safe-area-inset-bottom)]"
                >
                  <div className="relative overflow-hidden">
                    <div className="relative z-10 pb-8">
                      <ResumeDocument onNavigate={closeResume} embedded />
                    </div>
                    <DitherFooterHint seed={4} compact />
                  </div>
                </div>
              </motion.div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Print classic A4 Merriweather resume when printing from inside the modal */}
      {isOpen && pathname !== '/resume' && <ResumePrintSheet data={resumeData} />}
    </ResumeModalContext.Provider>
  );
}
