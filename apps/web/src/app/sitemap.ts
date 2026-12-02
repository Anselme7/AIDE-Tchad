import type { MetadataRoute } from 'next';
import { LOCALES, ROUTES, SLUGS, type Locale } from '@/i18n/config';
import { SITE_URL } from '@/lib/site';
import { api, type NewsItem, type ProjectItem } from '@/lib/api';

/** Plan du site XML : pages fixes dans les 3 langues + articles et projets publiés (PRD §5.5). */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const out: MetadataRoute.Sitemap = [];
  const alt = (path: (l: Locale) => string) => ({ languages: Object.fromEntries(LOCALES.map((l) => [l, `${SITE_URL}${path(l)}`])) });
  for (const key of ROUTES) {
    out.push(...LOCALES.map((l) => ({ url: `${SITE_URL}/${l}/${SLUGS[l][key]}`, changeFrequency: 'weekly' as const, alternates: alt((x) => `/${x}/${SLUGS[x][key]}`) })));
  }
  for (const l of LOCALES) {
    const [news, projects] = await Promise.all([
      api<{ items: NewsItem[] }>(`/public/news?locale=${l}&page=1`, 300),
      api<{ items: ProjectItem[] }>(`/public/projects?locale=${l}`, 300),
    ]);
    out.push(...(news?.items ?? []).filter((n) => !n.fallback).map((n) => ({ url: `${SITE_URL}/${l}/${SLUGS[l].news}/${n.slug}`, lastModified: n.publishedAt })));
    out.push(...(projects?.items ?? []).filter((p) => !p.fallback).map((p) => ({ url: `${SITE_URL}/${l}/${SLUGS[l].projects}/${p.slug}` })));
  }
  return out;
}
