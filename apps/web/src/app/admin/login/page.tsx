'use client';
import { useState } from 'react';
import { adm } from '@/lib/admin';

export default function Login() {
  const [needTotp, setNeedTotp] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true); setError('');
    try {
      await adm('/auth/login', { body: { email: f.get('email'), password: f.get('password'), totp: f.get('totp') || undefined } });
      window.location.href = '/admin';
    } catch (err) {
      const m = (err as Error).message;
      if (m === 'TOTP_REQUIRED') setNeedTotp(true);
      else setError(m);
    }
    setBusy(false);
  }

  return (
    <main className="grid min-h-screen place-items-center bg-paper-alt p-4">
      <form onSubmit={submit} className="card grid w-full max-w-sm gap-4 !p-7">
        <h1 className="text-2xl">Administration AIDE-Tchad</h1>
        <div className="fld"><label htmlFor="email">Adresse e-mail</label><input id="email" name="email" type="email" autoComplete="username" required /></div>
        <div className="fld"><label htmlFor="password">Mot de passe</label><input id="password" name="password" type="password" autoComplete="current-password" required /></div>
        {needTotp && <div className="fld"><label htmlFor="totp">Code de vérification (application d'authentification)</label><input id="totp" name="totp" inputMode="numeric" autoComplete="one-time-code" maxLength={8} required autoFocus /></div>}
        {error && <p role="alert" className="text-sm font-semibold text-red-700">{error}</p>}
        <button className="btn justify-center" disabled={busy}>Se connecter</button>
      </form>
    </main>
  );
}
