import Image from 'next/image';
import Link from 'next/link';
import type { Metadata } from 'next';
import { href, type Locale } from '@/i18n/config';
import { getDict } from '@/i18n/getDict';
import { pageMeta } from '@/lib/seo';
import { api, fmtDate, type NewsItem, type ProjectItem } from '@/lib/api';
import { Arrow, DomainRows } from '@/components/ui';

export function generateMetadata({ params }: { params: { locale: Locale } }): Metadata {
  const t = getDict(params.locale);
  return pageMeta({ locale: params.locale, key: 'home', title: `AIDE-Tchad · ${t.org}`, description: t.home.lead });
}

export default async function Home({ params }: { params: { locale: Locale } }) {
  const { locale } = params;
  const t = getDict(locale);
  const h = t.home;
  const [news, projects] = await Promise.all([
    api<{ items: NewsItem[] }>(`/public/news?locale=${locale}&page=1`),
    api<{ items: ProjectItem[] }>(`/public/projects?locale=${locale}&status=ONGOING`),
  ]);
  const latestNews = news?.items.slice(0, 3) ?? [];
  const latestProjects = projects?.items.slice(0, 3) ?? [];

  return (
    <>
      <section className="relative overflow-hidden bg-brand-dark py-12 text-white md:py-20">
        <svg aria-hidden="true" viewBox="0 0 400 400" fill="none" stroke="#fff" strokeWidth="2" className="pointer-events-none absolute -end-28 top-1/2 w-[760px] max-w-none -translate-y-1/2 opacity-[.14]">
          <circle cx="200" cy="200" r="190" /><circle cx="200" cy="200" r="150" /><circle cx="200" cy="200" r="110" />
        </svg>
        <div className="wrap relative grid items-center gap-10 md:grid-cols-[1.2fr_.8fr]">
          <div>
            <span className="eyebrow !text-[#8fe19a]">{t.ngo}</span>
            <h1 className="my-4 text-4xl tracking-tight md:text-6xl">{t.org}</h1>
            <p className="max-w-[56ch] text-lg text-[#d6cdf3]">{h.lead}</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link className="btn btn-light" href={href(locale, 'domains')}>{h.c1} <Arrow /></Link>
              <Link className="btn btn-ghost" href={href(locale, 'donate')}>{t.nav.donate}</Link>
            </div>
          </div>
          <div className="order-first md:order-none">
            <Image src="/logo-aide-tchad.jpg" alt={`AIDE-Tchad — ${t.org}`} width={330} height={330} priority
              className="mx-auto aspect-square w-[min(220px,60vw)] rounded-full bg-white shadow-[0_0_0_10px_rgba(255,255,255,.12),0_24px_60px_rgba(0,0,0,.35)] md:w-[min(330px,72vw)]" />
          </div>
        </div>
      </section>

      <section className="py-14 md:py-20">
        <div className="wrap grid items-start gap-10 md:grid-cols-[.8fr_1.2fr]">
          <div>
            <span className="eyebrow">{t.navS.domains}</span>
            <h2 className="mt-2 text-3xl md:text-4xl">{h.domTitle}</h2>
            <p className="mt-3 text-ink-muted">{h.domIntro}</p>
          </div>
          <DomainRows t={t} />
        </div>
      </section>

      <section className="bg-paper-alt py-14 md:py-20">
        <div className="wrap">
          <span className="eyebrow">{h.appEy}</span>
          <h2 className="mb-8 mt-2 text-3xl md:text-4xl">{h.appTitle}</h2>
          <div className="grid gap-7 md:grid-cols-3">
            {h.pillars.map(([title, text]) => (
              <div key={title}>
                <h3 className="inline-block border-t-[3px] border-brand pt-3.5 pe-6 text-xl">{title}</h3>
                <p className="mt-2.5 text-ink-muted">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-14 md:py-20">
        <div className="wrap grid gap-7 rounded-2xl border border-paper-line bg-white p-6 md:grid-cols-[1.1fr_.9fr] md:p-10">
          <div>
            <h2 className="text-2xl md:text-3xl">{h.proofTitle}</h2>
            <p className="mt-3 text-ink-muted">{h.proofText}</p>
          </div>
          <div className="grid content-center gap-1.5 rounded-xl border-[1.5px] border-dashed border-paper-line bg-paper p-5">
            <b className="font-display">{h.pendTitle}</b>
            <span className="text-ink-muted">{h.pendText}</span>
          </div>
        </div>
      </section>

      <section className="pb-14 md:pb-20">
        <div className="wrap grid gap-5 md:grid-cols-2">
          <div className="card grid content-start gap-3">
            <h3 className="text-lg">{h.soonProj}</h3>
            {latestProjects.length ? (
              <ul className="grid gap-2">{latestProjects.map((p) => <li key={p.id}><Link className="font-medium text-brand hover:underline" href={href(locale, 'projects', p.slug)}>{p.title}</Link></li>)}</ul>
            ) : <p className="text-[.95rem] text-ink-muted">{h.soonProjT}</p>}
            <Link className="font-semibold text-brand" href={href(locale, 'projects')}>{h.seeAll} <Arrow /></Link>
          </div>
          <div className="card grid content-start gap-3">
            <h3 className="text-lg">{h.soonNews}</h3>
            {latestNews.length ? (
              <ul className="grid gap-2">{latestNews.map((n) => <li key={n.id}><Link className="font-medium text-brand hover:underline" href={href(locale, 'news', n.slug)}>{n.title}</Link><span className="ms-2 text-sm text-ink-muted">{fmtDate(n.publishedAt, locale)}</span></li>)}</ul>
            ) : <p className="text-[.95rem] text-ink-muted">{h.soonNewsT}</p>}
            <Link className="font-semibold text-brand" href={href(locale, 'news')}>{h.seeAll} <Arrow /></Link>
          </div>
        </div>
      </section>

      <section className="pb-16">
        <div className="wrap">
          <div className="flex flex-wrap items-center justify-between gap-5 rounded-2xl bg-brand-soft p-6 md:p-10">
            <div>
              <h2 className="text-2xl md:text-3xl">{h.ctaTitle}</h2>
              <p className="mt-2 max-w-[52ch] text-ink-muted">{h.ctaText}</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link className="btn" href={href(locale, 'donate')}>{t.nav.donate}</Link>
              <Link className="btn btn-line" href={href(locale, 'partner')}>{t.nav.partner}</Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
