import Image from 'next/image';
import Link from 'next/link';
import type { Metadata } from 'next';
import { href, type Locale } from '@/i18n/config';
import { getDict } from '@/i18n/getDict';
import { pageMeta } from '@/lib/seo';
import { api, fmtDate, type NewsItem } from '@/lib/api';
import { Arrow, Empty, PageHead } from '@/components/ui';

export function generateMetadata({ params }: { params: { locale: Locale } }): Metadata {
  const t = getDict(params.locale);
  return pageMeta({ locale: params.locale, key: 'news', title: t.nav.news, description: t.news.intro });
}

export default async function News({ params, searchParams }: { params: { locale: Locale }; searchParams: { page?: string } }) {
  const { locale } = params;
  const t = getDict(locale);
  const page = Math.max(1, Number(searchParams.page) || 1);
  const data = await api<{ items: NewsItem[]; total: number }>(`/public/news?locale=${locale}&page=${page}`);
  const items = data?.items ?? [];
  const pages = Math.ceil((data?.total ?? 0) / 12);
  return (
    <>
      <PageHead eyebrow={t.ngo} title={t.nav.news} intro={t.news.intro} />
      <div className="wrap py-10 md:py-14">
        {items.length === 0 ? <Empty icon="news" title={t.news.eT} text={t.news.eP} /> : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((n) => (
              <Link key={n.id} href={href(locale, 'news', n.slug)} className="card grid content-start gap-2 overflow-hidden !p-0 no-underline transition hover:border-brand">
                {n.image && <Image src={n.image} alt="" width={640} height={360} className="aspect-video w-full object-cover" />}
                <div className="grid gap-2 p-5">
                  <time className="text-sm text-ink-muted" dateTime={n.publishedAt}>{fmtDate(n.publishedAt, locale)}</time>
                  <h2 className="text-xl">{n.title}</h2>
                  {n.summary && <p className="text-ink-muted">{n.summary}</p>}
                  <span className="font-semibold text-brand">{t.readMore} <Arrow /></span>
                </div>
              </Link>
            ))}
          </div>
        )}
        {pages > 1 && (
          <nav className="mt-8 flex flex-wrap gap-2" aria-label="Pagination">
            {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
              <Link key={n} href={`${href(locale, 'news')}?page=${n}`} aria-current={n === page ? 'page' : undefined}
                className={`rounded-lg border px-3.5 py-1.5 text-sm ${n === page ? 'border-brand bg-brand text-white' : 'border-paper-line bg-white'}`}>{n}</Link>
            ))}
          </nav>
        )}
      </div>
    </>
  );
}
