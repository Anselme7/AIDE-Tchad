import type { Metadata } from 'next';
import type { Locale } from '@/i18n/config';
import { getDict } from '@/i18n/getDict';
import { pageMeta } from '@/lib/seo';
import { api, type DocumentItem } from '@/lib/api';
import { Empty, Icon, PageHead } from '@/components/ui';

export function generateMetadata({ params }: { params: { locale: Locale } }): Metadata {
  const t = getDict(params.locale);
  return pageMeta({ locale: params.locale, key: 'publications', title: t.nav.publications, description: t.publications.intro });
}

const size = (b: number) => (b > 1048576 ? `${(b / 1048576).toFixed(1)} Mo` : `${Math.max(1, Math.round(b / 1024))} Ko`);

export default async function Publications({ params }: { params: { locale: Locale } }) {
  const t = getDict(params.locale);
  const data = await api<{ items: DocumentItem[] }>(`/public/documents?locale=${params.locale}`);
  const items = data?.items ?? [];
  return (
    <>
      <PageHead eyebrow={t.ngo} title={t.nav.publications} intro={t.publications.intro} />
      <div className="wrap py-10 md:py-14">
        {items.length === 0 ? <Empty icon="doc" title={t.publications.eT} text={t.publications.eP} /> : (
          <ul className="grid gap-4">
            {items.map((d) => (
              <li key={d.id} className="card flex flex-wrap items-center gap-4">
                <div className="grid h-12 w-12 place-items-center rounded-xl bg-brand-soft text-brand"><Icon name="doc" /></div>
                <div className="min-w-0 flex-1">
                  <h2 className="text-lg">{d.title}</h2>
                  <p className="text-sm text-ink-muted">{[d.year, size(d.size)].filter(Boolean).join(' · ')}{d.summary ? ` — ${d.summary}` : ''}</p>
                </div>
                <a className="btn btn-line" href={d.url} target="_blank" rel="noopener noreferrer">{t.download}</a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
