'use client';

import Link from 'next/link';
import { motion } from 'motion/react';
import { resumeData } from '@/data/resume';
import { withBasePath } from '@/lib/basePath';
import { ResumeDocument } from '@/components/ResumeDocument';
import { ResumePrintSheet } from '@/components/ResumePrintSheet';
import { DitherCornerHint } from '@/components/DitherCornerHint';
import { DitherFooterHint } from '@/components/DitherFooterHint';
import { DitherMark } from '@/components/DitherMark';

export function ResumeViewer() {
  const handlePrint = () => {
    if (typeof window !== 'undefined') {
      window.print();
    }
  };

  return (
    <>
      {/* Native Theme-Matched Standalone Resume Page (hidden when printing / generating PDF) */}
      <div className="no-print relative overflow-hidden min-h-screen">
        <DitherCornerHint seed={3} />
        <DitherFooterHint seed={3} />
        <div className="relative z-10 pt-28 md:pt-36 pb-24 px-4 sm:px-6 md:px-11 max-w-[960px] mx-auto min-h-screen flex flex-col">
        {/* Top Header, Breadcrumbs & Actions */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5 pb-6 border-b border-border mb-8 md:mb-10">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Link
                href="/"
                className="text-[11px] tracking-[0.14em] uppercase text-muted hover:text-fg transition-colors flex items-center gap-1.5"
                data-cursor
              >
                <svg width="12" height="12" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 7H2M2 7L7 12M2 7L7 2" />
                </svg>
                Home
              </Link>
              <span className="text-[11px] text-muted/40">/</span>
              <span className="inline-flex items-center gap-2 text-[11px] tracking-[0.14em] uppercase text-muted">
                <DitherMark seed={3} />
                Resume
              </span>
            </div>
            <h1 className="font-syne text-[clamp(28px,4vw,44px)] font-extrabold tracking-[-0.03em] leading-tight">
              Curriculum Vitae
            </h1>
            <p className="text-muted text-[13px] mt-1 font-light">
              {resumeData.name} · {resumeData.title}
            </p>
          </div>

          {/* Action Toolbar */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handlePrint}
              className="cta-border inline-flex items-center gap-1.5 bg-transparent border border-border rounded-full py-2 px-4 text-muted font-inter text-[11px] tracking-[0.08em] uppercase hover:bg-fg hover:text-bg hover:border-fg transition-all duration-300 cursor-pointer"
              data-cursor
              title="Print classic A4 resume"
            >
              <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 6V2h8v4M4 12H3a2 2 0 01-2-2V7a2 2 0 012-2h10a2 2 0 012 2v3a2 2 0 01-2 2h-1M4 9h8v5H4V9z" />
              </svg>
              Print
            </button>

            <a
              href={withBasePath('/resume.pdf')}
              download="Himan_Manduja_Resume.pdf"
              className="cta-border inline-flex items-center gap-1.5 bg-fg text-bg border border-fg rounded-full py-2 px-4 font-inter text-[11px] tracking-[0.08em] uppercase hover:bg-accent hover:border-accent hover:text-white transition-all duration-300 shadow-sm"
              data-cursor
              title="Download classic 1-page PDF resume"
            >
              <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M8 2v9M4 8l4 4 4-4M2 14h12" />
              </svg>
              Download PDF
            </a>
          </div>
        </div>

        {/* Native Resume Document Sheet */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: 'easeOut' }}
        >
          <ResumeDocument />
        </motion.div>

        {/* Minimal Page Footer matching /projects */}
        <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-7">
          <Link
            href="/#hero"
            className="text-[10px] uppercase tracking-[0.12em] text-muted transition-colors hover:text-fg"
            data-cursor
          >
            ← Back to home
          </Link>
          <Link
            href="/#contact"
            className="text-[10px] uppercase tracking-[0.12em] text-muted transition-colors hover:text-fg"
            data-cursor="hi"
          >
            Get in touch →
          </Link>
        </div>
        </div>
      </div>

      {/* Classic 1-page A4 Merriweather Sheet (rendered on Print & PDF export) */}
      <ResumePrintSheet data={resumeData} />
    </>
  );
}
