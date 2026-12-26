'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import { resumeData } from '@/data/resume';
import { withBasePath } from '@/lib/basePath';
import { ResumeDocument } from '@/components/ResumeDocument';
import { ResumePrintSheet } from '@/components/ResumePrintSheet';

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

export function ResumeModalProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);

  const openResume = useCallback(() => setIsOpen(true), []);
  const closeResume = useCallback(() => setIsOpen(false), []);

  // Automatically close the modal if the user navigates to another route.
  useEffect(() => {
    setIsOpen(false);
  }, [pathname]);

  // Lock page scroll and close on Escape while the modal is open.
  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.body.classList.add('resume-modal-open');

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.body.classList.remove('resume-modal-open');
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen]);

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
            className="no-print fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-5 md:p-8 bg-black/65 backdrop-blur-sm"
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
            <motion.div
              key="resume-modal-panel"
              className="resume-sheet relative w-full max-w-[920px] max-h-[92svh] sm:max-h-[90vh] rounded-t-2xl sm:rounded-2xl border border-border overflow-hidden flex flex-col"
              initial={{ opacity: 0, y: 28, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.985 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            >
              {/* Mobile Bottom-Sheet Handle */}
              <div className="flex justify-center pt-2.5 pb-1 bg-bg/90 sm:hidden shrink-0" aria-hidden="true">
                <span className="h-1 w-10 rounded-full bg-border-hover" />
              </div>

              {/* Sticky Modal Action Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-8 py-3 border-b border-border bg-bg/90 backdrop-blur-md shrink-0">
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

              {/* Scrollable Native Resume Content */}
              <div className="overflow-y-auto overscroll-contain flex-1 pb-[env(safe-area-inset-bottom)]">
                <ResumeDocument onNavigate={closeResume} embedded />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Print classic A4 Merriweather resume when printing from inside the modal */}
      {isOpen && pathname !== '/resume' && <ResumePrintSheet data={resumeData} />}
    </ResumeModalContext.Provider>
  );
}
