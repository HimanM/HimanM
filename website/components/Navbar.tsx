'use client';

import { useState, useEffect } from 'react';
import { useTheme } from 'next-themes';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useResumeModal } from '@/components/ResumeModalProvider';

export function Navbar() {
  const pathname = usePathname();
  const { theme, setTheme } = useTheme();
  const { isOpen: isResumeOpen, openResume } = useResumeModal();
  const [scrolled, setScrolled] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const handleScroll = () => {
      setScrolled(window.scrollY > 60);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const isResumePage = pathname === '/resume';

  const handleResumeClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (isResumePage || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
      return;
    }
    event.preventDefault();
    openResume();
  };

  return (
    <nav className={`fixed top-0 left-0 right-0 z-50 flex justify-between items-center gap-3 transition-all duration-500 print:hidden ${
      scrolled
        ? 'top-3 left-3 right-3 sm:left-4 sm:right-4 md:top-[16px] md:left-[8%] md:right-[8%] lg:left-[18%] lg:right-[18%] xl:left-[22%] xl:right-[22%] gap-3 md:gap-4 p-[11px_16px] sm:p-[12px_20px] md:p-[14px_28px] rounded-full bg-bg/85 backdrop-blur-md shadow-lg shadow-black/10 dark:shadow-black/25'
        : 'p-[16px_18px] sm:p-[18px_24px] md:py-[22px] md:px-[44px]'
    }`}>
      <Link href="/#hero" className="font-syne text-[14px] sm:text-[15px] font-extrabold tracking-tight shrink-0" data-cursor>
        himanm
      </Link>
      <div className="flex items-center gap-2.5 sm:gap-4 md:gap-7">
        {/* Mobile links */}
        <div className="flex items-center gap-3 md:hidden">
          <Link href="/projects" aria-current={pathname === '/projects' ? 'page' : undefined} className="text-[10px] uppercase tracking-[0.08em] text-muted hover:text-fg" data-cursor>
            Projects
          </Link>
          <Link
            href="/resume"
            onClick={handleResumeClick}
            aria-current={isResumePage ? 'page' : undefined}
            aria-haspopup={isResumePage ? undefined : 'dialog'}
            aria-expanded={isResumePage ? undefined : isResumeOpen}
            className={`text-[10px] uppercase tracking-[0.08em] transition-colors ${isResumePage || isResumeOpen ? 'text-accent' : 'text-muted hover:text-fg'}`}
            data-cursor
          >
            Resume
          </Link>
        </div>

        {/* Desktop nav: in-page scrollers first, Resume popup trigger on the right */}
        <ul className="hidden md:flex items-center gap-7">
          <li>
            <Link href={pathname.startsWith('/projects') ? '/projects' : '/#work'} aria-current={pathname === '/projects' ? 'page' : undefined} className="text-xs font-normal tracking-widest uppercase text-muted hover:text-fg relative after:absolute after:bottom-[-2px] after:left-0 after:h-[1px] after:w-0 hover:after:w-full after:bg-fg after:transition-all after:duration-300" data-cursor>
              Projects
            </Link>
          </li>
          <li>
            <Link href="/#about" className="text-xs font-normal tracking-widest uppercase text-muted hover:text-fg relative after:absolute after:bottom-[-2px] after:left-0 after:h-[1px] after:w-0 hover:after:w-full after:bg-fg after:transition-all after:duration-300" data-cursor>
              About
            </Link>
          </li>
          <li>
            <Link href="/#contact" className="text-xs font-normal tracking-widest uppercase text-muted hover:text-fg relative after:absolute after:bottom-[-2px] after:left-0 after:h-[1px] after:w-0 hover:after:w-full after:bg-fg after:transition-all after:duration-300" data-cursor>
              Contact
            </Link>
          </li>
          <li aria-hidden="true" className="h-3.5 w-px bg-border" />
          <li>
            <Link
              href="/resume"
              onClick={handleResumeClick}
              aria-current={isResumePage ? 'page' : undefined}
              aria-haspopup={isResumePage ? undefined : 'dialog'}
              aria-expanded={isResumePage ? undefined : isResumeOpen}
              className={`inline-flex items-center gap-1.5 text-xs font-normal tracking-widest uppercase relative after:absolute after:bottom-[-2px] after:left-0 after:h-[1px] after:bg-accent after:transition-all after:duration-300 transition-colors ${
                isResumePage || isResumeOpen
                  ? 'text-fg after:w-full'
                  : 'text-muted hover:text-fg after:w-0 hover:after:w-full'
              }`}
              data-cursor
            >
              Resume
            </Link>
          </li>
        </ul>

        <button
          type="button"
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          className="flex items-center gap-1.5 bg-transparent border border-border rounded-full py-1.5 px-3 max-[360px]:px-2 md:px-3.5 text-muted font-inter text-[10px] md:text-[11px] tracking-widest uppercase hover:bg-fg hover:text-bg hover:border-fg transition-all duration-300 cursor-pointer"
          data-cursor
        >
          <span className="text-[13px]">{mounted && theme === 'dark' ? '◐' : '◑'}</span>
          <span>{mounted && theme === 'dark' ? 'Light' : 'Dark'}</span>
        </button>
      </div>
    </nav>
  );
}
