import type { Metadata } from 'next';
import type { Locale } from '@/i18n/config';
import { getDict } from '@/i18n/getDict';
import { pageMeta } from '@/lib/seo';
import { api, type ProjectItem } from '@/lib/api';
import { PageHead } from '@/components/ui';
import { DonateForm } from '@/components/forms/DonateForm';

export function generateMetadata({ params }: { params: { locale: Locale } }): Metadata {
  const t = getDict(params.locale);
  return pageMeta({ locale: params.locale, key: 'donate', title: t.nav.donate, description: t.donate.intro });
}

export default async function Donate({ params }: { params: { locale: Locale } }) {
  const { locale } = params;
  const t = getDict(locale);
  const data = await api<{ items: ProjectItem[] }>(`/public/projects?locale=${locale}&status=ONGOING`);
  const projects = (data?.items ?? []).map((p) => ({ value: `p:${p.id}`, label: p.title }));
  return (
    <>
      <PageHead eyebrow={t.ngo} title={t.nav.donate} intro={t.donate.intro} />
      <div className="wrap py-10 md:py-14"><DonateForm t={t} locale={locale} projects={projects} /></div>
    </>
  );
}
