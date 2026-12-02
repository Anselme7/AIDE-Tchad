'use client';
import { useState } from 'react';
import { adm, useLoad } from '@/lib/admin';

interface User { id: string; email: string; name: string; active: boolean; totpEnabled: boolean; lastLoginAt: string | null; role: { name: string } }
interface Setting { key: string; value: unknown; isPublic: boolean }
interface Log { id: string; action: string; createdAt: string; ip: string | null; user: { name: string } | null }

export default function System() {
  const users = useLoad<User[]>('/admin/users');
  const settings = useLoad<Setting[]>('/admin/settings');
  const audit = useLoad<Log[]>('/admin/audit');
  const [err, setErr] = useState('');
  const run = async (fn: () => Promise<unknown>, after: () => Promise<void>) => { setErr(''); try { await fn(); await after(); } catch (e) { setErr((e as Error).message); } };

  return (
    <div className="grid gap-8">
      <h1 className="text-3xl">Système</h1>
      {err && <p role="alert" className="font-semibold text-red-700">{err}</p>}

      <section className="grid gap-3">
        <h2 className="text-xl">Comptes administrateurs</h2>
        <div className="overflow-x-auto"><table className="w-full min-w-[620px] border-collapse text-sm">
          <thead><tr className="border-b border-paper-line text-ink-muted"><th className="p-2 text-start">Nom</th><th className="p-2 text-start">Rôle</th><th className="p-2 text-start">A2F</th><th className="p-2 text-start">Dernière connexion</th><th /></tr></thead>
          <tbody>{users.data?.map((u) => (
            <tr key={u.id} className="border-b border-paper-line">
              <td className="p-2">{u.name}<div className="text-xs text-ink-muted" dir="ltr">{u.email}</div></td>
              <td className="p-2">{u.role.name}</td><td className="p-2">{u.totpEnabled ? 'Active' : 'Non'}</td>
              <td className="p-2">{u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString('fr-FR') : '—'}</td>
              <td className="p-2 text-end">
                <button className="text-brand underline" onClick={() => run(() => adm(`/admin/users/${u.id}`, { method: 'PATCH', body: { active: !u.active } }), users.reload)}>{u.active ? 'Désactiver' : 'Réactiver'}</button>{' '}
                <button className="text-brand underline" onClick={() => run(() => adm(`/admin/users/${u.id}`, { method: 'PATCH', body: { reset2fa: true } }), users.reload)}>Réinitialiser A2F</button>
              </td>
            </tr>))}</tbody>
        </table></div>
        <form className="card grid gap-3 sm:grid-cols-2" onSubmit={(e) => {
          e.preventDefault(); const form = e.currentTarget; const f = new FormData(form);
          void run(async () => { await adm('/admin/users', { body: { name: f.get('name'), email: f.get('email'), role: f.get('role'), password: f.get('password') } }); form.reset(); }, users.reload);
        }}>
          <div className="fld"><label htmlFor="u-name">Nom</label><input id="u-name" name="name" required /></div>
          <div className="fld"><label htmlFor="u-email">E-mail</label><input id="u-email" name="email" type="email" required /></div>
          <div className="fld"><label htmlFor="u-role">Rôle</label><select id="u-role" name="role"><option value="CONTENT_ADMIN">Contenu</option><option value="FINANCE">Finance</option><option value="SUPER_ADMIN">Super administrateur</option></select></div>
          <div className="fld"><label htmlFor="u-pw">Mot de passe provisoire (12 caractères min.)</label><input id="u-pw" name="password" type="password" minLength={12} required autoComplete="new-password" /></div>
          <button className="btn w-fit">Créer le compte</button>
        </form>
      </section>

      <section className="grid gap-3">
        <h2 className="text-xl">Paramètres</h2>
        {settings.data?.map((s) => (
          <form key={s.key} className="card flex flex-wrap items-end gap-3" onSubmit={(e) => {
            e.preventDefault(); const raw = String(new FormData(e.currentTarget).get('value'));
            let value: unknown = raw; try { value = JSON.parse(raw); } catch { /* texte simple */ }
            void run(() => adm(`/admin/settings/${s.key}`, { method: 'PUT', body: { value } }), settings.reload);
          }}>
            <div className="fld min-w-[220px] flex-1"><label htmlFor={`s-${s.key}`}>{s.key} {s.isPublic ? '(public)' : '(privé)'}</label><input id={`s-${s.key}`} name="value" defaultValue={typeof s.value === 'string' ? s.value : JSON.stringify(s.value)} /></div>
            <button className="btn !py-2.5">Enregistrer</button>
          </form>
        ))}
        <p className="text-sm text-ink-muted">Pour publier les totaux de dons sur le site, passez « publish_donation_totals » à true (uniquement après décision de la direction).</p>
      </section>

      <section className="grid gap-3">
        <h2 className="text-xl">Journal des opérations</h2>
        <ul className="card grid gap-1.5 text-sm">
          {audit.data?.map((l) => <li key={l.id}><time className="text-ink-muted">{new Date(l.createdAt).toLocaleString('fr-FR')}</time> · {l.user?.name ?? 'Système'} · {l.action}{l.ip ? <span className="text-ink-muted"> · {l.ip}</span> : null}</li>)}
        </ul>
      </section>
    </div>
  );
}
