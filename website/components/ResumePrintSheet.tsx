import { Fragment } from 'react';
import type { ResumeData } from '@/data/resume';

function renderBold(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={index} className="font-bold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <Fragment key={index}>{part}</Fragment>;
  });
}

function PrintIcon({ kind }: { kind: 'pin' | 'mail' | 'phone' | 'globe' | 'linkedin' | 'github' }) {
  const cls = 'inline-block shrink-0 align-[-1.2pt] mr-[2pt]';
  switch (kind) {
    case 'pin':
      return (
        <svg className={cls} width="7.2pt" height="7.2pt" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 110-5 2.5 2.5 0 010 5z" />
        </svg>
      );
    case 'mail':
      return (
        <svg className={cls} width="7.2pt" height="7.2pt" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M20 4H4a2 2 0 00-2 2v12a2 2 0 002 2h16a2 2 0 002-2V6a2 2 0 00-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z" />
        </svg>
      );
    case 'phone':
      return (
        <svg className={cls} width="7.2pt" height="7.2pt" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M17 1H7a2 2 0 00-2 2v18a2 2 0 002 2h10a2 2 0 002-2V3a2 2 0 00-2-2zm-5 20a1.25 1.25 0 110-2.5 1.25 1.25 0 010 2.5zm5-4H7V4h10v13z" />
        </svg>
      );
    case 'globe':
      return (
        <svg className={cls} width="7.2pt" height="7.2pt" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="9.5" />
          <path d="M2.5 12h19M12 2.5a14.5 14.5 0 010 19M12 2.5a14.5 14.5 0 000 19" />
        </svg>
      );
    case 'linkedin':
      return (
        <svg className={cls} width="7.2pt" height="7.2pt" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M19 3H5a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2V5a2 2 0 00-2-2zM8.34 18.34H5.67v-8h2.67v8zM7 9.19a1.55 1.55 0 110-3.1 1.55 1.55 0 010 3.1zm11.34 9.15h-2.67v-3.9c0-.93-.02-2.13-1.3-2.13-1.3 0-1.5 1.02-1.5 2.06v3.97h-2.67v-8h2.56v1.09h.04a2.8 2.8 0 012.53-1.39c2.7 0 3.2 1.78 3.2 4.1v4.2z" />
        </svg>
      );
    case 'github':
      return (
        <svg className={cls} width="7.2pt" height="7.2pt" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M12 2C6.48 2 2 6.58 2 12.26c0 4.54 2.87 8.39 6.84 9.75.5.09.68-.22.68-.49 0-.24-.01-.88-.01-1.73-2.78.62-3.37-1.37-3.37-1.37-.46-1.18-1.11-1.5-1.11-1.5-.91-.64.07-.62.07-.62 1 .07 1.53 1.06 1.53 1.06.9 1.57 2.35 1.12 2.92.85.09-.66.35-1.12.64-1.37-2.22-.26-4.56-1.14-4.56-5.08 0-1.12.39-2.04 1.03-2.76-.1-.26-.45-1.3.1-2.72 0 0 .84-.27 2.75 1.05a9.3 9.3 0 015 0c1.91-1.32 2.75-1.05 2.75-1.05.55 1.42.2 2.46.1 2.72.64.72 1.03 1.64 1.03 2.76 0 3.95-2.34 4.82-4.57 5.07.36.32.68.94.68 1.9 0 1.37-.01 2.48-.01 2.82 0 .27.18.59.69.49A10.27 10.27 0 0022 12.26C22 6.58 17.52 2 12 2z" />
        </svg>
      );
  }
}

/**
 * Classic 1-page A4 Merriweather resume layout used both for browser printing
 * (`@media print`) and automated `/resume.pdf` generation from `resumeData`.
 */
export function ResumePrintSheet({ data }: { data: ResumeData }) {
  return (
    <article className="resume-print-sheet hidden print:block" aria-hidden="true">
      {/* Centered Name & Contact Header */}
      <header className="text-center mb-[5pt]">
        <h1 className="text-[14.5pt] font-bold leading-[1.2] tracking-[0.005em] mb-[4pt]">
          {data.name}
        </h1>
        <div className="flex flex-wrap items-center justify-center gap-x-[7pt] gap-y-[2pt] text-[6.5pt] font-light leading-[1.35]">
          <span className="inline-flex items-center">
            <PrintIcon kind="pin" />
            <span>{data.location}</span>
          </span>
          <a href={`mailto:${data.email}`} className="inline-flex items-center no-underline text-inherit">
            <PrintIcon kind="mail" />
            <span>{data.email}</span>
          </a>
          <span className="inline-flex items-center">
            <PrintIcon kind="phone" />
            <span>{data.phone}</span>
          </span>
          <a href={data.websiteUrl} className="inline-flex items-center text-inherit">
            <PrintIcon kind="globe" />
            <span className="underline">{data.websiteLabel}</span>
          </a>
          <a href={data.linkedinUrl} className="inline-flex items-center text-inherit">
            <PrintIcon kind="linkedin" />
            <span className="underline">{data.linkedinLabel}</span>
          </a>
          <a href={data.githubUrl} className="inline-flex items-center text-inherit">
            <PrintIcon kind="github" />
            <span className="underline">{data.githubLabel}</span>
          </a>
        </div>
      </header>

      {/* Professional Summary */}
      <section className="resume-print-section">
        <h2 className="resume-print-heading">PROFESSIONAL SUMMARY</h2>
        <p className="text-[7.5pt] font-light leading-[1.42]">{data.summary}</p>
      </section>

      {/* Education (2-column layout matching original PDF) */}
      <section className="resume-print-section">
        <h2 className="resume-print-heading">EDUCATION</h2>
        <div className="grid grid-cols-2 gap-x-[32pt] mt-[2pt]">
          {data.education.map((edu) => (
            <div key={edu.degree}>
              <h3 className="text-[9pt] font-bold leading-[1.3]">{edu.degree}</h3>
              <p className="text-[7.5pt] font-light leading-[1.4] mt-[1pt]">
                {edu.school} &bull; {edu.honors} &bull; {edu.year}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Project Experience */}
      <section className="resume-print-section">
        <h2 className="resume-print-heading">PROJECT EXPERIENCE</h2>
        <div className="flex flex-col gap-[6.5pt]">
          {data.projects.map((project) => (
            <div key={project.title}>
              <h3 className="text-[9pt] font-bold leading-[1.3]">
                <a href={project.repository} className="underline text-inherit">
                  {project.title}
                </a>
              </h3>
              <p className="text-[7.5pt] font-light italic leading-[1.35] mt-[1pt] mb-[2pt]">
                {project.stack}
              </p>
              <ul className="list-disc pl-[10pt] m-0 space-y-[1.5pt] text-[7.5pt] font-light leading-[1.38]">
                {project.bullets.map((bullet, idx) => (
                  <li key={idx} className="pl-[1.5pt]">
                    {renderBold(bullet)}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* Certifications & Achievements */}
      <section className="resume-print-section">
        <h2 className="resume-print-heading">CERTIFICATIONS &amp; ACHIEVEMENTS</h2>
        <ul className="list-none p-0 m-0 space-y-[1.4pt] text-[7.5pt] font-light leading-[1.4]">
          {data.certifications.map((line) => (
            <li key={line.items.map((item) => item.label).join('|')}>
              {line.items.map((item, idx) => (
                <Fragment key={item.label}>
                  {idx > 0 && (
                    <strong className="font-bold">{item.separator ?? ' / '}</strong>
                  )}
                  <a href={item.url} className="no-underline text-inherit">
                    {item.label}
                  </a>
                </Fragment>
              ))}
              <strong className="font-bold"> – {line.issuer}</strong>
            </li>
          ))}
        </ul>
      </section>

      {/* Skills */}
      <section className="resume-print-section">
        <h2 className="resume-print-heading">SKILLS</h2>
        <ul className="list-none p-0 m-0 space-y-[1.5pt] text-[7.5pt] font-light leading-[1.42]">
          {data.skills.map((group) => (
            <li key={group.category}>
              <strong className="font-bold">{group.category}: </strong>
              <span>{group.items.join(', ')}.</span>
            </li>
          ))}
        </ul>
      </section>
    </article>
  );
}
