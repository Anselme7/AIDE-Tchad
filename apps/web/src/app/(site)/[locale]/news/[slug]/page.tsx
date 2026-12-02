import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { href, type Locale } from '@/i18n/config';
import { getDict } from '@/i18n/getDict';
import { pageMeta } from '@/lib/seo';
import { api, fmtDate } from '@/lib/api';
import { SITE_URL } from '@/lib/site';
import { FallbackNote, PageHead } from '@/components/ui';

interface Article {
  title: string; summary: string | null; body: string | null; fallback: boolean; seoTitle: string | null; seoDescription: string | null;
  publishedAt: string; image: string | null; gallery: string[]; tags: string[]; alternates: Partial<Record<Locale, string>>;
}

const load = (slug: string, locale: Locale) => api<Article>(`/public/news/${encodeURIComponent(slug)}?locale=${locale}`);

export async function generateMetadata({ params }: { params: { locale: Locale; slug: string } }): Promise<Metadata> {
  const a = await load(params.slug, params.locale);
  if (!a) return {};
  return pageMeta({ locale: params.locale, key: 'news', title: a.seoTitle ?? a.title, description: a.seoDescription ?? a.summary ?? '', sub: a.alternates, image: a.image });
}

export default async function Article({ params }: { params: { locale: Locale; slug: string } }) {
  const { locale } = params;
  const a = await load(params.slug, locale);
  if (!a) notFound();
  const t = getDict(locale);
  const share = encodeURIComponent(`${SITE_URL}${href(locale, 'news', params.slug)}`);
  const ld = { '@context': 'https://schema.org', '@type': 'NewsArticle', headline: a.title, datePublished: a.publishedAt, image: a.image ? [a.image] : undefined, inLanguage: locale, publisher: { '@type': 'NGO', name: 'AIDE-Tchad' } };
  return (
    <>
      <PageHead eyebrow={`${t.published} ${fmtDate(a.publishedAt, locale)}`} title={a.title} intro={a.summary} />
      <article className="wrap py-10 md:py-14">
        <FallbackNote t={t} show={a.fallback} />
        {a.image && <Image src={a.image} alt="" width={1120} height={630} priority className="mb-8 aspect-video w-full rounded-2xl object-cover" />}
        {a.body && <div className="prose-site" dangerouslySetInnerHTML={{ __html: a.body }} />}
        {a.gallery.length > 0 && (
          <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{a.gallery.map((g) => <Image key={g} src={g} alt="" width={480} height={320} className="aspect-[3/2] w-full rounded-xl object-cover" />)}</div>
        )}
        <div className="mt-10 flex flex-wrap items-center gap-3 border-t border-paper-line pt-6 text-sm">
          <span className="font-semibold">{t.foot.share} :</span>
          <a className="text-brand hover:underline" target="_blank" rel="noopener noreferrer" href={`https://wa.me/?text=${share}`}>{t.foot.wa}</a>
          <a className="text-brand hover:underline" target="_blank" rel="noopener noreferrer" href={`https://www.facebook.com/sharer/sharer.php?u=${share}`}>{t.foot.fb}</a>
          <a className="text-brand hover:underline" target="_blank" rel="noopener noreferrer" href={`https://www.linkedin.com/sharing/share-offsite/?url=${share}`}>{t.foot.li}</a>
          <Link className="ms-auto font-semibold text-brand" href={href(locale, 'news')}><span className="flip inline-block">←</span> {t.back}</Link>
        </div>
      </article>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
    </>
  );
}
