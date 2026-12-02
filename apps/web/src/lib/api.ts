const ORIGIN = process.env.API_ORIGIN ?? 'http://localhost:4000';

/** Lecture publique côté serveur. Si l'API est indisponible, le site s'affiche quand même (états vides). */
export async function api<T>(path: string, revalidate = 60): Promise<T | null> {
  try {
    const r = await fetch(`${ORIGIN}/api${path}`, { next: { revalidate } });
    return r.ok ? ((await r.json()) as T) : null;
  } catch {
    return null;
  }
}

export interface NewsItem { id: string; slug: string; title: string; summary: string | null; fallback: boolean; publishedAt: string; image: string | null; category: string | null; tags: string[] }
export interface ProjectItem { id: string; reference: string; slug: string; title: string; summary: string | null; fallback: boolean; domain: string; status: keyof typeof import('./site').STATUS_INDEX; location: string | null; startDate: string | null; endDate: string | null }
export interface PartnerItem { id: string; name: string; url: string | null; logo: string | null; description: string | null }
export interface DocumentItem { id: string; title: string; summary: string | null; kind: string; year: number | null; url: string; size: number }

export const fmtDate = (iso: string | null | undefined, locale: string) =>
  iso ? new Intl.DateTimeFormat(locale === 'ar' ? 'ar-TD' : locale, { dateStyle: 'long' }).format(new Date(iso)) : '';
