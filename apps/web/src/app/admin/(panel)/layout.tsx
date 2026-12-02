'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { adm, ApiError } from '@/lib/admin';

interface Me { user: { name: string; email: string; role: 'SUPER_ADMIN' | 'CONTENT_ADMIN' | 'FINANCE'; totpEnabled: boolean }; require2fa: boolean }

const NAV: { href: string; label: string; roles: string[] }[] = [
  { href: '/admin', label: 'Tableau de bord', roles: ['SUPER_ADMIN', 'CONTENT_ADMIN', 'FINANCE'] },
  { href: '/admin/content/news', label: 'Actualités', roles: ['SUPER_ADMIN', 'CONTENT_ADMIN'] },
  { href: '/admin/content/projects', label: 'Projets', roles: ['SUPER_ADMIN', 'CONTENT_ADMIN'] },
  { href: '/admin/content/pages', label: 'Pages', roles: ['SUPER_ADMIN', 'CONTENT_ADMIN'] },
  { href: '/admin/content/partners', label: 'Partenaires', roles: ['SUPER_ADMIN', 'CONTENT_ADMIN'] },
  { href: '/admin/content/documents', label: 'Publications', roles: ['SUPER_ADMIN', 'CONTENT_ADMIN'] },
  { href: '/admin/inbox', label: 'Messages', roles: ['SUPER_ADMIN', 'CONTENT_ADMIN'] },
  { href: '/admin/donations', label: 'Dons', roles: ['SUPER_ADMIN', 'FINANCE'] },
  { href: '/admin/system', label: 'Système', roles: ['SUPER_ADMIN'] },
];

function TwoFactorSetup({ onDone }: { onDone: () => void }) {
  const [setup, setSetup] = useState<{ secret: string; otpauthUrl: string } | null>(null);
  const [error, setError] = useState('');
  return (
    <div className="card mx-auto my-10 grid max-w-md gap-4 !p-7">
      <h1 className="text-2xl">Activez la double authentification</h1>
      <p className="text-ink-muted">Ce compte donne accès à des données sensibles. Installez une application d'authentification (Google Authenticator, Aegis, FreeOTP…), puis saisissez le code.</p>
      {!setup ? (
        <button className="btn w-fit" onClick={async () => setSetup(await adm('/auth/2fa/setup', { method: 'POST', body: {} }))}>Commencer</button>
      ) : (
        <form className="grid gap-3" onSubmit={async (e) => {
          e.preventDefault();
          try { await adm('/auth/2fa/enable', { body: { code: new FormData(e.currentTarget).get('code') } }); onDone(); }
          catch (err) { setError((err as Error).message); }
        }}>
          <p className="text-sm">Clé à saisir dans l'application : <code className="break-all rounded bg-paper-alt px-1.5 py-0.5" dir="ltr">{setup.secret}</code></p>
          <p className="break-all text-xs text-ink-muted" dir="ltr">{setup.otpauthUrl}</p>
          <div className="fld"><label htmlFor="code">Code à 6 chiffres</label><input id="code" name="code" inputMode="numeric" maxLength={8} required /></div>
          {error && <p role="alert" className="text-sm font-semibold text-red-700">{error}</p>}
          <button className="btn w-fit">Activer</button>
        </form>
      )}
    </div>
  );
}

export default function PanelLayout({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const [me, setMe] = useState<Me | null>(null);
  const load = () => adm<Me>('/auth/me').then(setMe).catch((e) => { if (e instanceof ApiError && e.status === 401) window.location.href = '/admin/login'; });
  useEffect(() => { void load(); }, []);

  if (!me) return <p className="p-8 text-ink-muted">Chargement…</p>;
  if (me.require2fa && !me.user.totpEnabled) return <TwoFactorSetup onDone={load} />;

  return (
    <div className="min-h-screen bg-paper md:grid md:grid-cols-[230px_1fr]">
      <aside className="border-b border-paper-line bg-white p-4 md:border-b-0 md:border-e">
        <p className="font-display text-lg font-bold">AIDE-Tchad</p>
        <p className="mb-4 text-xs text-ink-muted">{me.user.name} · {me.user.role}</p>
        <nav className="flex flex-wrap gap-1 md:grid">
          {NAV.filter((n) => n.roles.includes(me.user.role)).map((n) => (
            <Link key={n.href} href={n.href} className={`rounded-lg px-3 py-2 text-sm font-medium ${path === n.href || (n.href !== '/admin' && path?.startsWith(n.href)) ? 'bg-brand-soft text-brand' : 'text-ink-muted hover:bg-paper-alt'}`}>{n.label}</Link>
          ))}
          <button className="rounded-lg px-3 py-2 text-start text-sm font-medium text-red-700 hover:bg-red-50"
            onClick={async () => { await adm('/auth/logout', { method: 'POST', body: {} }); window.location.href = '/admin/login'; }}>Se déconnecter</button>
        </nav>
      </aside>
      <main className="min-w-0 p-5 md:p-8">{children}</main>
    </div>
  );
}
