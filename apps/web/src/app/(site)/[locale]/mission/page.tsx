import type { Metadata } from 'next';
import type { Locale } from '@/i18n/config';
import { getDict } from '@/i18n/getDict';
import { pageMeta } from '@/lib/seo';
import { api } from '@/lib/api';
import { FallbackNote, PageHead } from '@/components/ui';

interface CmsPage { body: string | null; fallback: boolean }

export function generateMetadata({ params }: { params: { locale: Locale } }): Metadata {
  const t = getDict(params.locale);
  return pageMeta({ locale: params.locale, key: 'mission', title: t.nav.mission, description: t.mission.m });
}

export default async function Mission({ params }: { params: { locale: Locale } }) {
  const t = getDict(params.locale);
  const m = t.mission;
  const cms = await api<CmsPage>(`/public/pages/mission?locale=${params.locale}`);
  return (
    <>
      <PageHead eyebrow={t.ngo} title={t.nav.mission} intro={m.intro} />
      <div className="wrap grid gap-10 py-10 md:py-14">
        <FallbackNote t={t} show={!!cms?.fallback} />
        {cms?.body ? (
          <div className="prose-site" dangerouslySetInnerHTML={{ __html: cms.body }} />
        ) : (
          <>
            <div className="grid gap-8 md:grid-cols-2">
              <div className="prose-site"><h2 className="!mt-0 text-2xl">{m.mT}</h2><p>{m.m}</p></div>
              <div className="prose-site"><h2 className="!mt-0 text-2xl">{m.vT}</h2><p>{m.v}</p></div>
            </div>
            <div>
              <h2 className="text-2xl">{m.valT}</h2>
              <div className="mt-5 grid gap-5 md:grid-cols-2">
                {m.vals.map(([title, text]) => (
                  <div key={title} className="border-s-[3px] border-leaf px-4 py-1"><h3 className="text-lg">{title}</h3><p className="mt-1 text-ink-muted">{text}</p></div>
                ))}
              </div>
              <p className="mt-5 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900">{m.note}</p>
            </div>
          </>
        )}
      </div>
    </>
  );
}
