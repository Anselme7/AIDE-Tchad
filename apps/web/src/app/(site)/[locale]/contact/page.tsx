import type { Metadata } from 'next';
import type { Locale } from '@/i18n/config';
import { getDict } from '@/i18n/getDict';
import { pageMeta } from '@/lib/seo';
import { CONTACT_EMAIL, SEAT, WHATSAPP_DISPLAY, WHATSAPP_URL } from '@/lib/site';
import { PageHead } from '@/components/ui';
import { ContactForm } from '@/components/forms/ContactForms';

export function generateMetadata({ params }: { params: { locale: Locale } }): Metadata {
  const t = getDict(params.locale);
  return pageMeta({ locale: params.locale, key: 'contact', title: t.nav.contact, description: t.contact.intro });
}

export default function Contact({ params }: { params: { locale: Locale } }) {
  const { locale } = params;
  const t = getDict(locale);
  const c = t.contact;
  return (
    <>
      <PageHead eyebrow={t.ngo} title={t.nav.contact} intro={c.intro} />
      <div className="wrap grid items-start gap-9 py-10 md:grid-cols-[1.25fr_.75fr] md:py-14">
        <ContactForm t={t} locale={locale} />
        <div className="card grid gap-4">
          <h3 className="text-base">{c.infoT}</h3>
          <p><b>{c.addr}</b><br />{SEAT[locale]}</p>
          <p><b>{c.mail}</b><br /><span dir="ltr" className="inline-block font-semibold">{CONTACT_EMAIL}</span></p>
          <p>
            <b>{t.waLabel}</b><br />
            <a dir="ltr" className="inline-block font-semibold text-brand hover:underline" href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">{WHATSAPP_DISPLAY}</a>
          </p>
          <a className="btn w-fit !bg-[#25d366]" href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">{t.waCta}</a>
        </div>
      </div>
    </>
  );
}
