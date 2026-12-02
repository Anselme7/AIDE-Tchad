import Image from 'next/image';
import Link from 'next/link';
import { ROUTES, href, type Locale } from '@/i18n/config';
import type { Dict } from '@/i18n/getDict';
import { CONTACT_EMAIL, SEAT, SITE_URL, WHATSAPP_DISPLAY, WHATSAPP_URL } from '@/lib/site';

export function Footer({ locale, t }: { locale: Locale; t: Dict }) {
  const share = encodeURIComponent(`${SITE_URL}/${locale}`);
  const link = 'text-brand-soft/90 hover:text-white hover:underline';
  return (
    <footer className="bg-brand-dark text-[#d6cdf3]">
      <div className="wrap grid gap-9 py-12 sm:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr_1fr]">
        <div>
          <div className="mb-3 flex items-center gap-3 font-display text-xl font-bold text-white">
            <Image src="/logo-aide-tchad.jpg" alt="" width={48} height={48} className="rounded-full" /> AIDE-Tchad
          </div>
          <p>{t.org}</p>
          <p className="mt-2 text-sm">{t.foot.tag}</p>
        </div>
        <div>
          <h4 className="mb-3 font-display font-bold text-white">{t.foot.nav}</h4>
          <ul className="grid gap-1.5">{ROUTES.slice(1, 6).map((k) => <li key={k}><Link className={link} href={href(locale, k)}>{t.nav[k]}</Link></li>)}</ul>
        </div>
        <div>
          <h4 className="mb-3 font-display font-bold text-white">&nbsp;</h4>
          <ul className="grid gap-1.5">{ROUTES.slice(6).map((k) => <li key={k}><Link className={link} href={href(locale, k)}>{t.nav[k]}</Link></li>)}</ul>
        </div>
        <div>
          <h4 className="mb-3 font-display font-bold text-white">{t.foot.contact}</h4>
          <ul className="grid gap-1.5">
            <li>{SEAT[locale]}</li>
            <li><span dir="ltr" className="inline-block text-white">{CONTACT_EMAIL}</span></li>
            <li><a className={link} href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">{t.waLabel} <span dir="ltr" className="inline-block">{WHATSAPP_DISPLAY}</span></a></li>
          </ul>
          <h4 className="mb-3 mt-5 font-display font-bold text-white">{t.foot.share}</h4>
          <ul className="grid gap-1.5">
            <li><a className={link} target="_blank" rel="noopener noreferrer" href={`https://wa.me/?text=${share}`}>{t.foot.wa}</a></li>
            <li><a className={link} target="_blank" rel="noopener noreferrer" href={`https://www.facebook.com/sharer/sharer.php?u=${share}`}>{t.foot.fb}</a></li>
            <li><a className={link} target="_blank" rel="noopener noreferrer" href={`https://www.linkedin.com/sharing/share-offsite/?url=${share}`}>{t.foot.li}</a></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/15 py-4 text-sm"><div className="wrap">{t.foot.rights}</div></div>
    </footer>
  );
}
