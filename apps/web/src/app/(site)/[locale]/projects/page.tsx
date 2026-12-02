import Link from 'next/link';
import type { Metadata } from 'next';
import type { Locale } from '@/i18n/config';
import { href } from '@/i18n/config';
import { getDict } from '@/i18n/getDict';
import { pageMeta } from '@/lib/seo';
import { api, fmtDate, type ProjectItem } from '@/lib/api';
import { DOMAINS, DOMAIN_KEY, STATUS_INDEX } from '@/lib/site';
import { Empty, PageHead } from '@/components/ui';

export function generateMetadata({ params }: { params: { locale: Locale } }): Metadata {
  const t = getDict(params.locale);
  return pageMeta({ locale: params.locale, key: 'projects', title: t.nav.projects, description: t.projects.intro });
}

export default async function Projects({ params, searchParams }: { params: { locale: Locale }; searchParams: { status?: string; domain?: string } }) {
  const { locale } = params;
  const t = getDict(locale);
  const p = t.projects;
  const qs = new URLSearchParams({ locale });
  if (searchParams.status) qs.set('status', searchParams.status);
  if (searchParams.domain) qs.set('domain', searchParams.domain);
  const data = await api<{ items: ProjectItem[] }>(`/public/projects?${qs}`);
  const items = data?.items ?? [];
  const base = href(locale, 'projects');
  const chip = (active: boolean) => `rounded-full border px-3.5 py-1 text-sm ${active ? 'border-brand bg-brand text-white' : 'border-paper-line bg-white text-ink-muted hover:border-brand'}`;
  const q = (k: string, v?: string) => { const u = new URLSearchParams(searchParams as Record<string, string>); v ? u.set(k, v) : u.delete(k); const s = u.toString(); return s ? `${base}?${s}` : base; };

  return (
    <>
      <PageHead eyebrow={t.ngo} title={t.nav.projects} intro={p.intro} />
      <div className="wrap py-10 md:py-14">
        <div className="mb-3 flex flex-wrap gap-2" aria-label={p.stT}>
          <Link className={chip(!searchParams.status)} href={q('status')}>{t.all}</Link>
          {(Object.keys(STATUS_INDEX) as (keyof typeof STATUS_INDEX)[]).map((s) => <Link key={s} className={chip(searchParams.status === s)} href={q('status', s)}>{p.st[STATUS_INDEX[s]]}</Link>)}
        </div>
        <div className="mb-8 flex flex-wrap gap-2" aria-label={t.domainLabel}>
          <Link className={chip(!searchParams.domain)} href={q('domain')}>{t.all}</Link>
          {DOMAINS.map((d) => <Link key={d} className={chip(searchParams.domain === d)} href={q('domain', d)}>{t.dom[DOMAIN_KEY[d]][0]}</Link>)}
        </div>
        {items.length === 0 ? <Empty icon="folder" title={p.eT} text={p.eP} /> : (
          <div className="grid gap-5 md:grid-cols-2">
            {items.map((x) => (
              <Link key={x.id} href={href(locale, 'projects', x.slug)} className="card grid content-start gap-2 no-underline transition hover:border-brand">
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                  <span className="rounded-full bg-leaf-soft px-2.5 py-1 text-leaf">{p.st[STATUS_INDEX[x.status]]}</span>
                  <span className="text-ink-muted">{x.reference}</span>
                </div>
                <h2 className="text-xl">{x.title}</h2>
                {x.summary && <p className="text-ink-muted">{x.summary}</p>}
                <p className="text-sm text-ink-muted">{t.dom[DOMAIN_KEY[x.domain as (typeof DOMAINS)[number]]]?.[0]}{x.location ? ` · ${x.location}` : ''}{x.startDate ? ` · ${fmtDate(x.startDate, locale)}` : ''}</p>
              </Link>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
