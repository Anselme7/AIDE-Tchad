import type { Metadata } from 'next';
import { LOCALES, SLUGS, type Locale, type RouteKey } from '@/i18n/config';
import { SITE_URL } from './site';

const OG_LOCALE: Record<Locale, string> = { fr: 'fr_FR', en: 'en_US', ar: 'ar_AR' };

/** Métadonnées traduites, canonique, hreflang et Open Graph (PRD §5.5 et §14). */
export function pageMeta(opts: {
  locale: Locale;
  key: RouteKey;
  title: string;
  description: string;
  /** slug de détail par langue (actualités, projets) ; sinon la même page existe dans les trois langues */
  sub?: Partial<Record<Locale, string>>;
  image?: string | null;
}): Metadata {
  const { locale, key, title, description, sub, image } = opts;
  const url = (l: Locale) => `${SITE_URL}/${l}/${SLUGS[l][key]}${sub?.[l] ? `/${sub[l]}` : ''}`;
  const available = LOCALES.filter((l) => !sub || sub[l]);
  const languages: Record<string, string> = Object.fromEntries(available.map((l) => [l, url(l)]));
  if (available.includes('fr')) languages['x-default'] = url('fr');
  return {
    title,
    description,
    alternates: { canonical: url(locale), languages },
    openGraph: { title, description, url: url(locale), siteName: 'AIDE-Tchad', locale: OG_LOCALE[locale], type: 'website', images: image ? [image] : undefined },
    twitter: { card: image ? 'summary_large_image' : 'summary', title, description },
  };
}
