import { notFound } from 'next/navigation';
import Link from 'next/link';
import type { Metadata } from 'next';
import { href, type Locale } from '@/i18n/config';
import { getDict } from '@/i18n/getDict';
import { pageMeta } from '@/lib/seo';
import { api, fmtDate } from '@/lib/api';
import { DOMAINS, DOMAIN_KEY, STATUS_INDEX } from '@/lib/site';
import { Arrow, FallbackNote, PageHead } from '@/components/ui';

interface Project {
  title: string; summary: string | null; body: string | null; data: { objectives?: string; results?: string } | null; fallback: boolean;
  seoTitle: string | null; seoDescription: string | null; reference: string; domain: (typeof DOMAINS)[number]; status: keyof typeof STATUS_INDEX;
  location: string | null; startDate: string | null; endDate: string | null; budget: string | null; budgetCurrency: string | null;
  indicators: { label: string; unit: string | null; target: string | null; value: string | null }[];
  partners: { name: string; url: string | null; logo: string | null }[];
  alternates: Partial<Record<Locale, string>>;
}

const load = (slug: string, locale: Locale) => api<Project>(`/public/projects/${encodeURIComponent(slug)}?locale=${locale}`);

export async function generateMetadata({ params }: { params: { locale: Locale; slug: string } }): Promise<Metadata> {
  const p = await load(params.slug, params.locale);
  if (!p) return {};
  return pageMeta({ locale: params.locale, key: 'projects', title: p.seoTitle ?? p.title, description: p.seoDescription ?? p.summary ?? '', sub: p.alternates });
}

export default async function ProjectPage({ params }: { params: { locale: Locale; slug: string } }) {
  const { locale } = params;
  const p = await load(params.slug, locale);
  if (!p) notFound();
  const t = getDict(locale);
  const row = (k: string, v?: string | null) => v ? <div className="grid gap-1 border-b border-paper-line py-3 last:border-0 sm:grid-cols-[.4fr_1fr]"><dt className="text-sm text-ink-muted">{k}</dt><dd className="font-medium">{v}</dd></div> : null;
  const period = [fmtDate(p.startDate, locale), fmtDate(p.endDate, locale)].filter(Boolean).join(' → ');
  return (
    <>
      <PageHead eyebrow={`${t.projects.st[STATUS_INDEX[p.status]]} · ${p.reference}`} title={p.title} intro={p.summary} />
      <div className="wrap grid items-start gap-9 py-10 md:grid-cols-[1.25fr_.75fr] md:py-14">
        <article className="prose-site">
          <FallbackNote t={t} show={p.fallback} />
          {p.body && <div dangerouslySetInnerHTML={{ __html: p.body }} />}
          {p.data?.objectives && <><h2>{t.objectives}</h2><p className="whitespace-pre-line">{p.data.objectives}</p></>}
          {p.data?.results && <><h2>{t.results}</h2><p className="whitespace-pre-line">{p.data.results}</p></>}
          {p.indicators.length > 0 && (
            <>
              <h2>{t.indicators}</h2>
              <ul>{p.indicators.map((i) => <li key={i.label}>{i.label} : <b>{i.value ?? '–'}</b>{i.unit ? ` ${i.unit}` : ''}{i.target ? ` / ${i.target}` : ''}</li>)}</ul>
            </>
          )}
          <p><Link href={href(locale, 'projects')}><span className="flip inline-block">←</span> {t.back}</Link></p>
        </article>
        <aside className="grid gap-4">
          <dl className="card !py-2">
            {row(t.domainLabel, t.dom[DOMAIN_KEY[p.domain]][0])}
            {row(t.location, p.location)}
            {row(t.period, period)}
            {row(t.budget, p.budget ? `${Number(p.budget).toLocaleString(locale)} ${p.budgetCurrency ?? ''}` : null)}
          </dl>
          {p.partners.length > 0 && (
            <div className="card"><h3 className="mb-2 text-base">{t.nav.partners}</h3><ul className="grid gap-1.5">{p.partners.map((x) => <li key={x.name}>{x.url ? <a className="text-brand hover:underline" href={x.url} target="_blank" rel="noopener noreferrer">{x.name}</a> : x.name}</li>)}</ul></div>
          )}
          <Link className="btn" href={href(locale, 'donate')}>{t.nav.donate} <Arrow /></Link>
        </aside>
      </div>
    </>
  );
}
