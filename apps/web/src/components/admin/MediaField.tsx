'use client';
import { useState } from 'react';
import { adm } from '@/lib/admin';

/** Téléverse un fichier (image ou PDF) et renvoie l'identifiant du média. Le serveur contrôle type, taille et contenu. */
export function MediaField({ label, value, onChange, accept }: { label: string; value?: string | null; onChange: (id: string | null) => void; accept: string }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  async function pick(file?: File) {
    if (!file) return;
    setBusy(true); setErr('');
    try {
      const f = new FormData();
      f.append('file', file);
      const m = await adm<{ id: string }>('/admin/media', { form: f });
      onChange(m.id);
    } catch (e) { setErr((e as Error).message); }
    setBusy(false);
  }
  return (
    <div className="fld">
      <label>{label}</label>
      <input type="file" accept={accept} disabled={busy} onChange={(e) => pick(e.target.files?.[0])} />
      <div className="flex items-center gap-2 text-sm text-ink-muted">
        {busy ? 'Envoi…' : value ? <>Fichier enregistré <button type="button" className="text-brand underline" onClick={() => onChange(null)}>retirer</button></> : 'Aucun fichier'}
        {err && <span className="text-red-700">{err}</span>}
      </div>
    </div>
  );
}
