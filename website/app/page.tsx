import { Preloader } from '@/components/Preloader';
import { Navbar } from '@/components/Navbar';
import { AsciiCubesBackground } from '@/components/AsciiCubesBackground';
import { Hero } from '@/components/Hero';
import { Marquee } from '@/components/Marquee';
import { Work } from '@/components/Work';
import { About } from '@/components/About';
import { BadgesMarquee } from '@/components/BadgesMarquee';
import { Contact } from '@/components/Contact';
import profileData from '@/data/profile.json';
import certifications from '@/data/certifications.json';

export default function Home() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    '@id': 'https://www.himanm.com/#profile',
    url: 'https://www.himanm.com/',
    name: `${profileData.name} · ${profileData.title}`,
    description: profileData.heroDescription,
    inLanguage: 'en',
    isPartOf: { '@id': 'https://www.himanm.com/#website' },
    mainEntity: {
      '@type': 'Person',
      '@id': 'https://www.himanm.com/#person',
      hasCredential: certifications.map(credential => ({
        '@type': 'EducationalOccupationalCredential',
        name: 'credentialName' in credential ? credential.credentialName : credential.title,
        alternateName: credential.title,
        url: 'link' in credential ? credential.link : undefined,
        credentialCategory: 'category' in credential ? credential.category : undefined,
        recognizedBy: { '@type': 'Organization', name: 'issuerName' in credential ? credential.issuerName : credential.issuer },
        identifier: 'credentialId' in credential ? credential.credentialId : undefined,
        dateCreated: 'issuedOn' in credential ? credential.issuedOn : undefined,
        expires: 'expiresOn' in credential ? credential.expiresOn : undefined,
      })),
    },
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <Preloader />
      <AsciiCubesBackground />
      <Navbar />
      <main className="relative z-10">
        <Hero />
        <Marquee />
        <Work />
        <BadgesMarquee />
        <About />
        <Contact />
      </main>
    </>
  );
}
