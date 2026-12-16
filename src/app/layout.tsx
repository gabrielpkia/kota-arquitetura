import type { Metadata, Viewport } from 'next';
import { Cormorant_Garamond, Barlow, Caveat } from 'next/font/google';
import { site } from '@/config/site';
import './globals.css';
import { asset } from '@/lib/asset';

/* Tipografia — fontes livres (SIL Open Font License), servidas localmente pelo Next */
const serif = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['300', '400', '500'],
  style: ['normal', 'italic'],
  variable: '--font-serif',
  display: 'swap',
});
// Barlow: grotesca de desenho técnico, próxima da tipografia do cartão e da placa Kota
const sans = Barlow({ subsets: ['latin'], weight: ['300', '400', '500', '600'], variable: '--font-sans', display: 'swap' });
const hand = Caveat({ subsets: ['latin'], weight: ['400'], variable: '--font-hand', display: 'swap' });

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: site.seo.title,
  description: site.seo.description,
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    locale: site.locale,
    url: site.url,
    siteName: site.brand.full,
    title: site.seo.title,
    description: site.seo.description,
    images: [{ url: asset('/media/hero/desktop/poster.webp'), width: 1920, height: 1080, alt: site.brand.full }],
  },
  twitter: { card: 'summary_large_image', title: site.seo.title, description: site.seo.description },
  robots: { index: true, follow: true },
  icons: { icon: asset('/favicon.svg') },
};

export const viewport: Viewport = {
  themeColor: '#151514',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'ProfessionalService',
  name: site.brand.full,
  description: site.seo.description,
  url: site.url,
  email: site.contact.email,
  telephone: `+${site.contact.whatsapp}`,
  slogan: site.brand.tagline,
  logo: `${site.url}/favicon.svg`,
  areaServed: 'BR',
  ...(site.contact.city ? { address: { '@type': 'PostalAddress', addressLocality: site.contact.city, addressCountry: 'BR' } } : {}),
  sameAs: [site.contact.instagram],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${serif.variable} ${sans.variable} ${hand.variable}`}>
      <head>
        {/* Primeiro quadro do hero: prioridade máxima por proporção de tela */}
        <link rel="preload" as="image" href={asset('/media/hero/desktop/frame_0001.webp')} media="(min-aspect-ratio: 29/20)" fetchPriority="high" />
        <link rel="preload" as="image" href={asset('/media/hero/tablet/frame_0001.webp')} media="(min-aspect-ratio: 17/20) and (max-aspect-ratio: 29/20)" fetchPriority="high" />
        <link rel="preload" as="image" href={asset('/media/hero/mobile/frame_0001.webp')} media="(max-aspect-ratio: 17/20)" fetchPriority="high" />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
