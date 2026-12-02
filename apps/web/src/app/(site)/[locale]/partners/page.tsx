import Image from 'next/image';
import Link from 'next/link';
import type { Metadata } from 'next';
import { href, type Locale } from '@/i18n/config';
import { getDict } from '@/i18n/getDict';
import { pageMeta } from '@/lib/seo';
import { api, type PartnerItem } from '@/lib/api';
import { Empty, PageHead } from '@/components/ui';

export function generateMetadata({ params }: { params: { locale: Locale } }): Metadata {
  const t = getDict(params.locale);
  return pageMeta({ locale: params.locale, key: 'partners', title: t.nav.partners, description: t.partners.intro });
}

export default async function Partners({ params }: { params: { locale: Locale } }) {
  const { locale } = params;
  const t = getDict(locale);
  const data = await api<{ items: PartnerItem[] }>(`/public/partners?locale=${locale}`);
  const items = data?.items ?? [];
  return (
    <>
      <PageHead eyebrow={t.ngo} title={t.nav.partners} intro={t.partners.intro} />
      <div className="wrap grid gap-9 py-10 md:py-14">
        {items.length === 0 ? <Empty icon="team" title={t.partners.eT} text={t.partners.eP} /> : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {items.map((p) => {
              const inner = (
                <>
                  {p.logo ? <Image src={p.logo} alt={p.name} width={200} height={100} className="h-20 w-auto object-contain" /> : <span className="font-display text-lg font-bold">{p.name}</span>}
                  {p.description && <p className="text-sm text-ink-muted">{p.description}</p>}
                </>
              );
              return p.url
                ? <a key={p.id} href={p.url} target="_blank" rel="noopener noreferrer" className="card grid place-items-center gap-2 text-center no-underline hover:border-brand">{inner}</a>
                : <div key={p.id} className="card grid place-items-center gap-2 text-center">{inner}</div>;
            })}
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-brand-soft p-6">
          <h2 className="text-xl">{t.partners.cta}</h2>
          <Link className="btn" href={href(locale, 'partner')}>{t.nav.partner}</Link>
        </div>
      </div>
    </>
  );
}
