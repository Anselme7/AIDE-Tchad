import type { Metadata } from 'next';
import type { Locale } from '@/i18n/config';
import { getDict } from '@/i18n/getDict';
import { pageMeta } from '@/lib/seo';
import { PageHead } from '@/components/ui';
import { PartnerForm } from '@/components/forms/ContactForms';

export function generateMetadata({ params }: { params: { locale: Locale } }): Metadata {
  const t = getDict(params.locale);
  return pageMeta({ locale: params.locale, key: 'partner', title: t.nav.partner, description: t.partner.intro });
}

export default function BecomePartner({ params }: { params: { locale: Locale } }) {
  const t = getDict(params.locale);
  return (
    <>
      <PageHead eyebrow={t.ngo} title={t.nav.partner} intro={t.partner.intro} />
      <div className="wrap grid items-start gap-9 py-10 md:grid-cols-[1.25fr_.75fr] md:py-14">
        <PartnerForm t={t} locale={params.locale} />
        <div className="card"><h3 className="mb-2 text-base">{t.partner.sideT}</h3><ul className="list-disc ps-5 text-[.95rem] text-ink-muted">{t.partner.side.map((s) => <li key={s}>{s}</li>)}</ul></div>
      </div>
    </>
  );
}
