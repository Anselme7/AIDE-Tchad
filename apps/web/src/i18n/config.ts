export const LOCALES = ['fr', 'en', 'ar'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'fr';
export const DIR: Record<Locale, 'ltr' | 'rtl'> = { fr: 'ltr', en: 'ltr', ar: 'rtl' };
export const LANG_NAMES: Record<Locale, string> = { fr: 'Français', en: 'English', ar: 'العربية' };

export const ROUTES = ['home', 'about', 'mission', 'domains', 'projects', 'news', 'partners', 'publications', 'donate', 'partner', 'contact'] as const;
export type RouteKey = (typeof ROUTES)[number];

/** URLs propres par langue (PRD §5.5) : /fr/accueil, /en/home, /ar/home. Les dossiers du code utilisent les noms anglais. */
const EN: Record<RouteKey, string> = {
  home: 'home', about: 'about', mission: 'mission', domains: 'domains', projects: 'projects', news: 'news',
  partners: 'partners', publications: 'publications', donate: 'donate', partner: 'become-partner', contact: 'contact',
};
export const SLUGS: Record<Locale, Record<RouteKey, string>> = {
  fr: {
    home: 'accueil', about: 'a-propos', mission: 'mission', domains: 'domaines', projects: 'projets', news: 'actualites',
    partners: 'partenaires', publications: 'publications', donate: 'faire-un-don', partner: 'devenir-partenaire', contact: 'contact',
  },
  en: EN,
  ar: EN,
};
/** Nom du dossier interne (anglais) pour une clé de route. */
export const INTERNAL: Record<RouteKey, string> = EN;

export const isLocale = (v: string): v is Locale => (LOCALES as readonly string[]).includes(v);

export function href(locale: Locale, key: RouteKey, sub?: string) {
  return `/${locale}/${SLUGS[locale][key]}${sub ? `/${sub}` : ''}`;
}

/** Retrouve la clé de route depuis un segment d'URL localisé. */
export function routeFromSlug(locale: Locale, slug?: string): RouteKey | null {
  if (!slug) return 'home';
  return (ROUTES.find((k) => SLUGS[locale][k] === slug) ?? null) as RouteKey | null;
}
