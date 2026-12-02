'use client';
import { useState } from 'react';
import { adm, useLoad } from '@/lib/admin';

const STATUS: [string, string][] = [['NEW', 'Nouveau'], ['IN_PROGRESS', 'En cours'], ['ANSWERED', 'Répondu'], ['ARCHIVED', 'Archivé']];

interface Item { id: string; status: string; notes: string | null; createdAt: string; email: string; phone: string | null; message: string; locale: string; fullName?: string; subject?: string; organization?: string; contactName?: string; orgType?: string; interest?: string; mailSent?: boolean }

function List({ path, kind }: { path: string; kind: 'messages' | 'partnerships' }) {
  const { data, error, reload } = useLoad<Item[]>(`/admin/inbox/${kind}`);
  const [open, setOpen] = useState<string | null>(null);
  if (error) return <p role="alert" className="text-red-700">{error}</p>;
  if (!data) return <p className="text-ink-muted">Chargement…</p>;
  if (!data.length) return <p className="card text-ink-muted">Aucun élément.</p>;
  return (
    <ul className="grid gap-3">
      {data.map((m) => (
        <li key={m.id} className="card grid gap-2">
          <button className="text-start" onClick={() => setOpen(open === m.id ? null : m.id)}>
            <div className="flex flex-wrap items-center gap-2">
              <b>{kind === 'messages' ? m.subject : m.organization}</b>
              <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${m.status === 'NEW' ? 'bg-brand text-white' : 'bg-paper-alt text-ink-muted'}`}>{STATUS.find((s) => s[0] === m.status)?.[1]}</span>
              <span className="ms-auto text-xs text-ink-muted">{new Date(m.createdAt).toLocaleString('fr-FR')}</span>
            </div>
            <div className="text-sm text-ink-muted">{m.fullName ?? m.contactName} · <span dir="ltr">{m.email}</span>{m.phone ? <> · <span dir="ltr">{m.phone}</span></> : null} · {m.locale.toUpperCase()}</div>
          </button>
          {open === m.id && (
            <div className="grid gap-3 border-t border-paper-line pt-3">
              {m.orgType && <p className="text-sm">{m.orgType} · {m.interest}</p>}
              <p className="whitespace-pre-line">{m.message}</p>
              {kind === 'messages' && m.mailSent === false && <p className="text-sm text-amber-800">Le courriel de notification n’a pas pu partir : le message est bien enregistré ici.</p>}
              <div className="flex flex-wrap items-center gap-2">
                <select aria-label="Statut" value={m.status} onChange={async (e) => { await adm(`/admin/inbox/${kind}/${m.id}`, { method: 'PATCH', body: { status: e.target.value } }); void reload(); }} className="rounded-lg border border-paper-line px-2 py-1.5 text-sm">
                  {STATUS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
                <a className="btn btn-line !py-1.5 text-sm" href={`mailto:${m.email}`}>Répondre par e-mail</a>
              </div>
              <form className="grid gap-2" onSubmit={async (e) => { e.preventDefault(); await adm(`/admin/inbox/${kind}/${m.id}`, { method: 'PATCH', body: { notes: new FormData(e.currentTarget).get('notes') } }); void reload(); }}>
                <label className="text-sm font-semibold" htmlFor={`n-${m.id}`}>Notes internes</label>
                <textarea id={`n-${m.id}`} name="notes" defaultValue={m.notes ?? ''} className="min-h-[70px] rounded-lg border border-paper-line p-2" />
                <button className="btn w-fit !py-1.5 text-sm">Enregistrer la note</button>
              </form>
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

export default function Inbox() {
  const [tab, setTab] = useState<'messages' | 'partnerships'>('messages');
  return (
    <div className="grid gap-5">
      <h1 className="text-3xl">Messages</h1>
      <div role="tablist" className="flex gap-1">
        {([['messages', 'Contact'], ['partnerships', 'Partenariats']] as const).map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`rounded-lg px-4 py-2 text-sm font-semibold ${tab === k ? 'bg-brand text-white' : 'bg-white text-ink-muted'}`}>{l}</button>
        ))}
      </div>
      <List key={tab} path={tab} kind={tab} />
    </div>
  );
}
