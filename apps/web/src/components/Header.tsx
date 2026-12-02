'use client';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { LANG_NAMES, LOCALES, ROUTES, SLUGS, href, routeFromSlug, type Locale, type RouteKey } from '@/i18n/config';
import type { Dict } from '@/i18n/getDict';

const MAIN: RouteKey[] = ['about', 'mission', 'domains', 'projects', 'news', 'partners', 'publications', 'contact'];
const SHORT: Record<RouteKey, keyof Dict['navS']> = { about: 'about', mission: 'mission', domains: 'domains', projects: 'projects', news: 'news', partners: 'partners', publications: 'publications', contact: 'contact', home: 'about', donate: 'about', partner: 'about' };

export function Header({ locale, t }: { locale: Locale; t: Dict }) {
  const [open, setOpen] = useState(false);
  const path = usePathname() ?? '';
  const [, , slug] = path.split('/');
  const current = routeFromSlug(locale, slug) ?? routeFromSlug('en', slug);
  // Sélecteur de langue : même rubrique dans l'autre langue (les pages de détail renvoient à la liste).
  const switchHref = (l: Locale) => href(l, current ?? 'home');

  return (
    <header className="sticky top-0 z-50 border-b border-paper-line bg-white">
      <div className="wrap flex min-h-[68px] items-center gap-3">
        <Link href={href(locale, 'home')} className="flex min-w-0 items-center gap-2.5 no-underline">
          <Image src="/logo-aide-tchad.jpg" alt="" width={46} height={46} className="h-[46px] w-[46px] rounded-full" priority />
          <span>
            <b className="block font-display text-lg leading-none">AIDE-Tchad</b>
            <small className="mt-1 block text-xs text-ink-muted">{t.ngo}</small>
          </span>
        </Link>
        <nav aria-label="Navigation" className="ms-auto hidden gap-0.5 min-[1100px]:flex">
          {MAIN.map((k) => (
            <Link key={k} href={href(locale, k)} aria-current={current === k ? 'page' : undefined}
              className={`whitespace-nowrap rounded-lg px-2 py-2 text-sm font-medium ${current === k ? 'bg-brand-soft text-brand' : 'text-ink-muted hover:bg-paper-alt hover:text-ink'}`}>
              {t.navS[SHORT[k]]}
            </Link>
          ))}
        </nav>
        <div className="ms-auto flex items-center gap-2 min-[1100px]:ms-0">
          <div role="group" aria-label={t.langLabel} className="flex overflow-hidden rounded-full border border-paper-line">
            {LOCALES.map((l) => (
              <Link key={l} href={switchHref(l)} lang={l} hrefLang={l} aria-label={LANG_NAMES[l]} aria-current={l === locale ? 'true' : undefined}
                className={`px-2.5 py-1.5 text-xs font-semibold ${l === locale ? 'bg-brand text-white' : 'text-ink-muted'}`}>
                {l.toUpperCase()}
              </Link>
            ))}
          </div>
          <Link href={href(locale, 'donate')} className="btn hidden !px-4 !py-[9px] min-[1100px]:inline-flex">{t.nav.donate}</Link>
          <button type="button" aria-expanded={open} aria-controls="mobile-menu" aria-label={t.menu} onClick={() => setOpen((o) => !o)}
            className="grid h-11 w-11 place-items-center rounded-[10px] border border-paper-line min-[1100px]:hidden">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
          </button>
        </div>
      </div>
      {open && (
        <div id="mobile-menu" className="border-t border-paper-line bg-white pb-4 min-[1100px]:hidden">
          <div className="wrap">
            {ROUTES.map((k) => (
              <Link key={k} href={href(locale, k)} onClick={() => setOpen(false)} aria-current={current === k ? 'page' : undefined}
                className={`block border-b border-paper-line py-3 font-medium ${current === k ? 'font-semibold text-brand' : ''}`}>
                {t.nav[k]}
              </Link>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}
