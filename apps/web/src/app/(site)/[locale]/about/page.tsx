import type { Metadata } from 'next';
import type { Locale } from '@/i18n/config';
import { getDict } from '@/i18n/getDict';
import { pageMeta } from '@/lib/seo';
import { api } from '@/lib/api';
import { FallbackNote, PageHead } from '@/components/ui';

interface CmsPage { title: string; body: string | null; summary: string | null; fallback: boolean }

export function generateMetadata({ params }: { params: { locale: Locale } }): Metadata {
  const t = getDict(params.locale);
  return pageMeta({ locale: params.locale, key: 'about', title: t.nav.about, description: t.about.p1 });
}

export default async function About({ params }: { params: { locale: Locale } }) {
  const t = getDict(params.locale);
  const a = t.about;
  // Contenu éditable depuis l'administration ; à défaut, le texte institutionnel par défaut du dictionnaire.
  const cms = await api<CmsPage>(`/public/pages/about?locale=${params.locale}`);
  return (
    <>
      <PageHead eyebrow={t.ngo} title={t.nav.about} intro={t.org} />
      <div className="wrap grid items-start gap-9 py-10 md:grid-cols-[1.25fr_.75fr] md:py-14">
        <div className="prose-site">
          <FallbackNote t={t} show={!!cms?.fallback} />
          {cms?.body ? <div dangerouslySetInnerHTML={{ __html: cms.body }} /> : (<><p>{a.p1}</p><p>{a.p2}</p><p className="rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900">{a.note}</p></>)}
        </div>
        <dl className="overflow-hidden rounded-2xl border border-paper-line bg-white">
          {a.facts.map(([k, v]) => (
            <div key={k} className="grid gap-1 border-b border-paper-line px-5 py-3.5 last:border-0 sm:grid-cols-[.4fr_1fr] sm:gap-4">
              <dt className="text-sm text-ink-muted">{k}</dt><dd className="font-medium">{v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </>
  );
}
