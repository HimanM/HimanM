import type { Metadata } from 'next';
import { Inter, Merriweather, Syne } from 'next/font/google';
import './globals.css';
import { Providers } from '@/components/Providers';
import { Cursor } from '@/components/Cursor';

import profileData from '@/data/profile.json';

const isPreview = Boolean(process.env.NEXT_PUBLIC_BASE_PATH);
const searchDescription = 'Himan Manduja, a DevOps and Cloud Engineer candidate in Sri Lanka, holds AWS Solutions Architect Associate and RHCSA certifications. Explore projects and resume.';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
});

const syne = Syne({
  subsets: ['latin'],
  variable: '--font-syne',
});

const merriweather = Merriweather({
  subsets: ['latin'],
  weight: ['300', '400', '700'],
  style: ['normal', 'italic'],
  variable: '--font-merriweather',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL('https://www.himanm.com'),
  title: {
    default: `${profileData.name} · ${profileData.title}, Sri Lanka`,
    template: `%s · ${profileData.name}`,
  },
  description: searchDescription,
  authors: [{ name: profileData.name, url: 'https://www.himanm.com' }],
  creator: profileData.name,
  publisher: profileData.name,
  alternates: {
    canonical: 'https://www.himanm.com',
  },
  openGraph: {
    title: `${profileData.name} · ${profileData.title}`,
    description: searchDescription,
    url: 'https://www.himanm.com',
    siteName: `${profileData.name} Portfolio`,
    locale: 'en_US',
    type: 'website',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: `${profileData.name} · ${profileData.title}`,
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: `${profileData.name} · ${profileData.title}`,
    description: searchDescription,
    images: ['/og-image.png'],
  },
  robots: isPreview
    ? {
        index: false,
        follow: false,
      }
    : {
        index: true,
        follow: true,
        googleBot: {
          index: true,
          follow: true,
          'max-video-preview': -1,
          'max-image-preview': 'large',
          'max-snippet': -1,
        },
      },
  icons: {
    icon: `${process.env.NEXT_PUBLIC_BASE_PATH || ''}/icon.ico`,
    shortcut: `${process.env.NEXT_PUBLIC_BASE_PATH || ''}/icon.ico`,
    apple: `${process.env.NEXT_PUBLIC_BASE_PATH || ''}/icon.ico`,
  },
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Person',
      '@id': 'https://www.himanm.com/#person',
      name: profileData.name,
      alternateName: 'HimanM',
      description: profileData.heroDescription,
      image: {
        '@type': 'ImageObject',
        '@id': 'https://www.himanm.com/#portrait',
        url: 'https://www.himanm.com/images/himan-manduja-profile.png',
        contentUrl: 'https://www.himanm.com/images/himan-manduja-profile.png',
        caption: `${profileData.name} in graduation attire`,
      },
      givenName: profileData.firstName,
      familyName: profileData.lastName,
      url: 'https://www.himanm.com',
      mainEntityOfPage: { '@id': 'https://www.himanm.com/#profile' },
      jobTitle: profileData.title,
      alumniOf: {
        '@type': 'EducationalOrganization',
        name: profileData.education[0]?.school || 'Cardiff Metropolitan University, UK',
      },
      address: {
        '@type': 'PostalAddress',
        addressLocality: profileData.location.split(',')[0].trim(),
        addressCountry: 'LK',
      },
      email: `mailto:${profileData.email}`,
      sameAs: [
        profileData.socials.github,
        profileData.socials.linkedin,
        'https://www.credly.com/users/himan',
      ],
      knowsAbout: profileData.skills,
    },
    {
      '@type': 'WebSite',
      '@id': 'https://www.himanm.com/#website',
      url: 'https://www.himanm.com',
      name: `${profileData.name} Portfolio`,
      description: profileData.heroDescription,
      publisher: {
        '@id': 'https://www.himanm.com/#person',
      },
    },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
        />
      </head>
      <body className={`${inter.variable} ${syne.variable} ${merriweather.variable} font-inter bg-bg text-fg min-h-screen transition-colors duration-[400ms] antialiased overflow-x-hidden`} suppressHydrationWarning>
        <noscript><style>{'.project-reveal { opacity: 1 !important; transform: none !important; }'}</style></noscript>
        <Providers>
          {children}
          <Cursor />
        </Providers>
      </body>
    </html>
  );
}
