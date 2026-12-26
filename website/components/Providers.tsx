'use client';

import { ThemeProvider } from 'next-themes';
import { ResumeModalProvider } from '@/components/ResumeModalProvider';

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider attribute="data-theme" defaultTheme="dark" enableSystem>
      <ResumeModalProvider>{children}</ResumeModalProvider>
    </ThemeProvider>
  );
}
