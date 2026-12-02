import type { Metadata } from 'next';
import type { Locale } from '@/i18n/config';
import { getDict } from '@/i18n/getDict';
import { pageMeta } from '@/lib/seo';
import { DomainRows, PageHead } from '@/components/ui';

export function generateMetadata({ params }: { params: { locale: Locale } }): Metadata {
  const t = getDict(params.locale);
  return pageMeta({ locale: params.locale, key: 'domains', title: t.nav.domains, description: t.domainsIntro });
}

export default function Domains({ params }: { params: { locale: Locale } }) {
  const t = getDict(params.locale);
  return (
    <>
      <PageHead eyebrow={t.ngo} title={t.nav.domains} intro={t.domainsIntro} />
      <div className="wrap py-10 md:py-14"><DomainRows t={t} /></div>
    </>
  );
}
