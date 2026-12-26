import type { Metadata } from 'next';
import { Merriweather } from 'next/font/google';
import { Navbar } from '@/components/Navbar';
import { ResumeViewer } from '@/components/ResumeViewer';
import profileData from '@/data/profile.json';

const merriweather = Merriweather({
  subsets: ['latin'],
  weight: ['300', '400', '700'],
  style: ['normal', 'italic'],
  variable: '--font-merriweather',
  display: 'swap',
});

const description = `View and download ${profileData.name}'s resume: DevOps and Cloud Engineer candidate in Sri Lanka, with AWS Solutions Architect Associate and RHCSA certifications.`;

export const metadata: Metadata = {
  title: 'Resume',
  description,
  openGraph: {
    title: `${profileData.name} - Resume & Curriculum Vitae`,
    description,
    url: 'https://www.himanm.com/resume',
    siteName: profileData.name,
    type: 'profile',
    firstName: profileData.firstName,
    lastName: profileData.lastName,
    username: 'HimanM',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: `${profileData.name} resume` }],
  },
  twitter: {
    card: 'summary_large_image',
    title: `Resume · ${profileData.name}`,
    description,
    images: ['/og-image.png'],
  },
  alternates: {
    canonical: 'https://www.himanm.com/resume',
  },
};

export default function ResumePage() {
  return (
    <>
      <Navbar />
      <main className={`${merriweather.variable} bg-bg min-h-screen print:bg-white print:min-h-0`}>
        <ResumeViewer />
      </main>
    </>
  );
}
