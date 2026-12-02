import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Bricolage_Grotesque, Cairo, Figtree } from 'next/font/google';
import '../../globals.css';
import { DIR, LOCALES, isLocale } from '@/i18n/config';
import { getDict } from '@/i18n/getDict';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { WhatsAppButton } from '@/components/WhatsAppButton';
import { SITE_URL, WHATSAPP_DIGITS } from '@/lib/site';

const body = Figtree({ subsets: ['latin'], variable: '--font-body', display: 'swap' });
const display = Bricolage_Grotesque({ subsets: ['latin'], variable: '--font-display', display: 'swap' });
const arabic = Cairo({ subsets: ['arabic', 'latin'], variable: '--font-ar', display: 'swap' });

export const dynamicParams = false;
export const generateStaticParams = () => LOCALES.map((locale) => ({ locale }));

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: 'AIDE-Tchad', template: '%s · AIDE-Tchad' },
  icons: { icon: '/logo-aide-tchad.jpg' },
};

export default function LocaleLayout({ children, params }: { children: React.ReactNode; params: { locale: string } }) {
  if (!isLocale(params.locale)) notFound();
  const locale = params.locale;
  const t = getDict(locale);
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'NGO',
    name: 'AIDE-Tchad',
    alternateName: t.org,
    url: SITE_URL,
    logo: `${SITE_URL}/logo-aide-tchad.jpg`,
    email: 'contact@aide-tchad.org',
    telephone: `+${WHATSAPP_DIGITS}`,
    address: { '@type': 'PostalAddress', streetAddress: 'Quartier Tatala I', addressLocality: 'Sarh', addressCountry: 'TD' },
  };
  return (
    <html lang={locale} dir={DIR[locale]} className={`${body.variable} ${display.variable} ${arabic.variable}`}>
      <body>
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:start-2 focus:top-2 focus:z-[100] focus:rounded-md focus:bg-brand focus:px-4 focus:py-2 focus:text-white">{t.skip}</a>
        <Header locale={locale} t={t} />
        <main id="main">{children}</main>
        <Footer locale={locale} t={t} />
        <WhatsAppButton label={t.waCta} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      </body>
    </html>
  );
}
