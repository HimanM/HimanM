'use client';

import { Fragment } from 'react';
import Link from 'next/link';
import { motion } from 'motion/react';
import { resumeData } from '@/data/resume';
import { ResumePrintSheet } from '@/components/ResumePrintSheet';

function renderBold(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={index} className="font-medium text-fg">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <Fragment key={index}>{part}</Fragment>;
  });
}

function ContactIcon({ kind }: { kind: 'pin' | 'mail' | 'phone' | 'globe' | 'linkedin' | 'github' }) {
  const cls = 'w-3.5 h-3.5 shrink-0 text-muted group-hover:text-accent transition-colors';
  switch (kind) {
    case 'pin':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 21s7-5.6 7-11a7 7 0 10-14 0c0 5.4 7 11 7 11z" />
          <circle cx="12" cy="10" r="2.5" />
        </svg>
      );
    case 'mail':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="M3 7l9 6 9-6" />
        </svg>
      );
    case 'phone':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="6" y="2" width="12" height="20" rx="2" />
          <path d="M12 18h.01" />
        </svg>
      );
    case 'globe':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M3 12h18M12 3a14 14 0 010 18M12 3a14 14 0 000 18" />
        </svg>
      );
    case 'linkedin':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="3" />
          <path d="M8 11v5M8 8v.01M12 16v-5M16 16v-3a2 2 0 00-4 0" />
        </svg>
      );
    case 'github':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M9 19c-4.5 1.5-4.5-2.5-6-3m12 6v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 00-1.3-3.2 4.2 4.2 0 00-.1-3.2s-1.1-.3-3.5 1.3a12.3 12.3 0 00-6.2 0C6.5 2.8 5.4 3.1 5.4 3.1a4.2 4.2 0 00-.1 3.2A4.6 4.6 0 004 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V22" />
        </svg>
      );
  }
}

function SectionHeading({ title }: { title: string }) {
  return (
    <div className="pt-6 mt-7 border-t border-border">
      <h2 className="font-syne text-[11px] sm:text-[12px] font-bold tracking-[0.16em] uppercase text-fg pb-2 border-b border-fg/25 mb-4">
        {title}
      </h2>
    </div>
  );
}

export function ResumeViewer() {
  const handlePrint = () => {
    if (typeof window !== 'undefined') {
      window.print();
    }
  };

  return (
    <>
      {/* Native Theme-Matched Resume View (hidden when printing / generating PDF) */}
      <div className="no-print pt-28 md:pt-36 pb-24 px-4 sm:px-6 md:px-11 max-w-[960px] mx-auto min-h-screen flex flex-col">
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
              <span className="text-[11px] tracking-[0.14em] uppercase text-muted">Resume</span>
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
              className="cta-border inline-flex items-center gap-1.5 bg-transparent border border-border rounded-full py-2 px-4 text-muted font-inter text-[11px] tracking-[0.08em] uppercase hover:bg-fg hover:text-bg hover:border-fg transition-all duration-300"
              data-cursor
              title="Print classic A4 resume"
            >
              <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 6V2h8v4M4 12H3a2 2 0 01-2-2V7a2 2 0 012-2h10a2 2 0 012 2v3a2 2 0 01-2 2h-1M4 9h8v5H4V9z" />
              </svg>
              Print
            </button>

            <a
              href="/resume.pdf"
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
        <motion.article
          aria-label={`${resumeData.name} Resume`}
          className="resume-sheet w-full rounded-xl sm:rounded-2xl border border-border px-6 py-8 sm:px-11 sm:py-12 md:px-14 md:py-14 transition-colors duration-[400ms]"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: 'easeOut' }}
        >
          {/* Resume Document Header */}
          <header className="text-center pb-2">
            <h2 className="font-syne text-[clamp(26px,4vw,38px)] font-extrabold tracking-[-0.03em] leading-[1.08] text-fg">
              {resumeData.name}
            </h2>

            <div className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[12px] text-muted">
              <span className="inline-flex items-center gap-1.5">
                <ContactIcon kind="pin" />
                <span>{resumeData.location}</span>
              </span>

              <a
                href={`mailto:${resumeData.email}`}
                className="group inline-flex items-center gap-1.5 hover:text-fg transition-colors"
                data-cursor="hi"
              >
                <ContactIcon kind="mail" />
                <span>{resumeData.email}</span>
              </a>

              <a
                href={`tel:${resumeData.phone.replace(/[^+\d]/g, '')}`}
                className="group inline-flex items-center gap-1.5 hover:text-fg transition-colors"
                data-cursor
              >
                <ContactIcon kind="phone" />
                <span>{resumeData.phone}</span>
              </a>

              <Link
                href="/"
                className="group inline-flex items-center gap-1.5 hover:text-fg transition-colors"
                data-cursor
              >
                <ContactIcon kind="globe" />
                <span className="underline underline-offset-4 decoration-border-hover group-hover:decoration-accent">
                  {resumeData.websiteLabel}
                </span>
              </Link>

              <a
                href={resumeData.linkedinUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex items-center gap-1.5 hover:text-fg transition-colors"
                data-cursor
              >
                <ContactIcon kind="linkedin" />
                <span className="underline underline-offset-4 decoration-border-hover group-hover:decoration-accent">
                  {resumeData.linkedinLabel}
                </span>
              </a>

              <a
                href={resumeData.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex items-center gap-1.5 hover:text-fg transition-colors"
                data-cursor
              >
                <ContactIcon kind="github" />
                <span className="underline underline-offset-4 decoration-border-hover group-hover:decoration-accent">
                  {resumeData.githubLabel}
                </span>
              </a>
            </div>
          </header>

          {/* Professional Summary */}
          <section aria-labelledby="resume-summary">
            <div className="pt-6 mt-6 border-t border-border">
              <h2
                id="resume-summary"
                className="font-syne text-[11px] sm:text-[12px] font-bold tracking-[0.16em] uppercase text-fg pb-2 border-b border-fg/25 mb-4"
              >
                Professional Summary
              </h2>
            </div>
            <p className="text-[14px] sm:text-[14.5px] leading-[1.72] font-light text-fg/85">
              {resumeData.summary}
            </p>
          </section>

          {/* Education */}
          <section aria-labelledby="resume-education">
            <SectionHeading title="Education" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 sm:gap-10">
              {resumeData.education.map((edu) => (
                <div key={edu.degree}>
                  <h3 className="font-syne text-[15px] font-bold tracking-[-0.015em] text-fg leading-snug">
                    {edu.degree}
                  </h3>
                  <p className="text-[13px] text-muted mt-1 font-light leading-relaxed">
                    {edu.school} <span className="mx-1 text-muted/50">&bull;</span> {edu.honors}{' '}
                    <span className="mx-1 text-muted/50">&bull;</span>{' '}
                    <span className="tabular-nums">{edu.year}</span>
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Project Experience */}
          <section aria-labelledby="resume-projects">
            <SectionHeading title="Project Experience" />
            <div className="flex flex-col gap-7">
              {resumeData.projects.map((project) => (
                <div key={project.title}>
                  <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1.5 sm:gap-4">
                    <h3 className="font-syne text-[15px] sm:text-[16px] font-bold tracking-[-0.015em] leading-snug">
                      <a
                        href={project.repository}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-fg underline underline-offset-4 decoration-border-hover hover:text-accent hover:decoration-accent transition-colors"
                        data-cursor
                      >
                        {project.title}
                      </a>
                    </h3>
                    {project.caseStudySlug && (
                      <Link
                        href={`/projects/${project.caseStudySlug}`}
                        className="inline-flex items-center gap-1 text-[10px] tracking-[0.12em] uppercase text-muted hover:text-accent transition-colors whitespace-nowrap shrink-0"
                        data-cursor
                      >
                        Case Study
                        <svg width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M2 10L10 2M10 2H4M10 2V8" />
                        </svg>
                      </Link>
                    )}
                  </div>

                  <p className="text-[12.5px] italic text-muted mt-1 mb-2.5 font-light">
                    {project.stack}
                  </p>

                  <ul className="list-disc pl-5 space-y-1.5 text-[13.5px] sm:text-[14px] leading-[1.68] font-light text-fg/85 marker:text-muted">
                    {project.bullets.map((bullet, idx) => (
                      <li key={idx} className="pl-0.5">
                        {renderBold(bullet)}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>

          {/* Certifications & Achievements */}
          <section aria-labelledby="resume-certifications">
            <SectionHeading title="Certifications & Achievements" />
            <ul className="space-y-2 text-[13.5px] sm:text-[14px] leading-[1.6] font-light text-fg/85">
              {resumeData.certifications.map((line) => (
                <li
                  key={line.items.map((item) => item.label).join('|')}
                  className="flex flex-wrap items-baseline gap-x-1"
                >
                  {line.items.map((item, idx) => (
                    <Fragment key={item.label}>
                      {idx > 0 && (
                        <span className="font-medium text-muted mx-0.5">
                          {item.separator?.trim() ?? '/'}
                        </span>
                      )}
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:text-accent underline decoration-border-hover hover:decoration-accent underline-offset-4 transition-colors"
                        data-cursor
                      >
                        {item.label}
                      </a>
                    </Fragment>
                  ))}
                  <span className="font-medium text-muted">– {line.issuer}</span>
                </li>
              ))}
            </ul>
          </section>

          {/* Skills */}
          <section aria-labelledby="resume-skills">
            <SectionHeading title="Skills" />
            <ul className="space-y-2 text-[13.5px] sm:text-[14px] leading-[1.68] font-light text-fg/85">
              {resumeData.skills.map((group) => (
                <li key={group.category}>
                  <strong className="font-medium text-fg">{group.category}: </strong>
                  <span>{group.items.join(', ')}.</span>
                </li>
              ))}
            </ul>
          </section>
        </motion.article>

        {/* Bottom Metadata Row */}
        <div className="mt-5 flex flex-col sm:flex-row justify-between items-center text-[11px] text-muted/75 gap-2">
          <span>
            Interactive web resume · Download PDF for the classic 1-page A4 format.
          </span>
          <span>Updated 2026 · {resumeData.name}</span>
        </div>
      </div>

      {/* Classic 1-page A4 Merriweather Sheet (rendered on Print & PDF export) */}
      <ResumePrintSheet data={resumeData} />
    </>
  );
}
