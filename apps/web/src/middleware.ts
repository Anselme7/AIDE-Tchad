import { NextRequest, NextResponse } from 'next/server';
import { DEFAULT_LOCALE, INTERNAL, LOCALES, ROUTES, SLUGS, isLocale, type Locale } from '@/i18n/config';

function preferred(req: NextRequest): Locale {
  const header = req.headers.get('accept-language') ?? '';
  for (const part of header.split(',')) {
    const code = part.trim().slice(0, 2).toLowerCase();
    if ((LOCALES as readonly string[]).includes(code)) return code as Locale;
  }
  return DEFAULT_LOCALE;
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const [, first, second, ...rest] = pathname.split('/');

  // "/" -> page d'accueil dans la langue du navigateur
  if (!first) {
    const l = preferred(req);
    return NextResponse.redirect(new URL(`/${l}/${SLUGS[l].home}`, req.url));
  }
  if (!isLocale(first)) return NextResponse.next();
  const locale = first;

  // "/fr" -> "/fr/accueil"
  if (!second) return NextResponse.redirect(new URL(`/${locale}/${SLUGS[locale].home}`, req.url), 308);

  // URL localisée -> dossier interne
  const key = ROUTES.find((k) => SLUGS[locale][k] === second);
  if (key) {
    const target = key === 'home' ? `/${locale}` : `/${locale}/${INTERNAL[key]}${rest.length ? '/' + rest.join('/') : ''}`;
    if (target !== pathname) return NextResponse.rewrite(new URL(target, req.url));
  }
  return NextResponse.next();
}

export const config = { matcher: ['/((?!api|admin|_next|.*\\..*).*)'] };
