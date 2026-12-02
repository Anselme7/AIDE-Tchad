'use client';
import { useState } from 'react';
import { adm, useLoad } from '@/lib/admin';

interface Donation {
  id: string; mode: string; donorName: string | null; anonymous: boolean; contact: string | null; amount: string; currency: string; method: string;
  donatedAt: string; reference: string | null; status: string; proofUrl: string | null; receiptNumber: string | null; rejectionReason: string | null;
  project: { reference: string } | null; domain: string | null;
}
interface Summary { byStatus: { status: string; currency: string; _sum: { amount: string | null }; _count: number }[]; byMonth: Record<string, number> }

const LABEL: Record<string, string> = { PENDING_VERIFICATION: 'À vérifier', CONFIRMED: 'Confirmé', REJECTED: 'Rejeté', FAILED: 'Échoué' };
const COLOR: Record<string, string> = { PENDING_VERIFICATION: 'bg-amber-100 text-amber-900', CONFIRMED: 'bg-leaf-soft text-leaf', REJECTED: 'bg-red-100 text-red-800', FAILED: 'bg-red-100 text-red-800' };

export default function Donations() {
  const [status, setStatus] = useState('PENDING_VERIFICATION');
  const { data, error, reload } = useLoad<Donation[]>(`/admin/donations${status ? `?status=${status}` : ''}`);
  const sum = useLoad<Summary>('/admin/donations/summary');
  const [err, setErr] = useState('');
  const act = async (id: string, action: 'confirm' | 'reject') => {
    setErr('');
    try {
      const reason = action === 'reject' ? window.prompt('Motif du rejet (facultatif)') ?? undefined : undefined;
      await adm(`/admin/donations/${id}/${action}`, { method: 'POST', body: { reason } });
      await reload(); await sum.reload();
    } catch (e) { setErr((e as Error).message); }
  };
  const fmt = (v: string | number, c: string) => `${Number(v).toLocaleString('fr-FR')} ${c}`;

  return (
    <div className="grid gap-6">
      <h1 className="text-3xl">Dons</h1>
      {sum.data && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {sum.data.byStatus.map((s) => (
            <div key={`${s.status}-${s.currency}`} className="card"><div className="text-sm text-ink-muted">{LABEL[s.status]} · {s.currency}</div><div className="font-display text-2xl font-bold">{fmt(s._sum.amount ?? 0, s.currency)}</div><div className="text-xs text-ink-muted">{s._count} don(s)</div></div>
          ))}
        </div>
      )}
      <div className="flex flex-wrap gap-1.5">
        {[['', 'Tous'], ...Object.entries(LABEL)].map(([v, l]) => (
          <button key={v} onClick={() => setStatus(v)} className={`rounded-full border px-3.5 py-1 text-sm ${status === v ? 'border-brand bg-brand text-white' : 'border-paper-line bg-white text-ink-muted'}`}>{l}</button>
        ))}
      </div>
      {(error || err) && <p role="alert" className="text-red-700">{error || err}</p>}
      {!data ? <p className="text-ink-muted">Chargement…</p> : data.length === 0 ? <p className="card text-ink-muted">Aucun don dans cette catégorie.</p> : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-sm">
            <thead><tr className="border-b border-paper-line text-ink-muted"><th className="p-2 text-start">Date</th><th className="p-2 text-start">Donateur</th><th className="p-2 text-start">Montant</th><th className="p-2 text-start">Moyen · réf.</th><th className="p-2 text-start">Statut</th><th /></tr></thead>
            <tbody>
              {data.map((d) => (
                <tr key={d.id} className="border-b border-paper-line align-top">
                  <td className="p-2">{new Date(d.donatedAt).toLocaleDateString('fr-FR')}</td>
                  <td className="p-2">{d.anonymous ? 'Anonyme' : d.donorName ?? '—'}{d.contact && <div className="text-xs text-ink-muted" dir="ltr">{d.contact}</div>}</td>
                  <td className="p-2 font-semibold">{fmt(d.amount, d.currency)}</td>
                  <td className="p-2">{d.method}<div className="text-xs text-ink-muted" dir="ltr">{d.reference ?? '—'}</div>{d.proofUrl && <a className="text-brand underline" href={d.proofUrl} target="_blank" rel="noopener noreferrer">Justificatif</a>}</td>
                  <td className="p-2"><span className={`rounded-full px-2 py-0.5 text-xs font-bold ${COLOR[d.status]}`}>{LABEL[d.status]}</span>{d.receiptNumber && <div className="text-xs text-ink-muted">Reçu {d.receiptNumber}</div>}{d.rejectionReason && <div className="text-xs text-ink-muted">{d.rejectionReason}</div>}</td>
                  <td className="p-2 text-end">
                    {d.status === 'PENDING_VERIFICATION' && (
                      <div className="flex justify-end gap-2">
                        <button className="btn !px-3 !py-1.5 text-sm" onClick={() => act(d.id, 'confirm')}>Confirmer</button>
                        <button className="btn btn-line !px-3 !py-1.5 text-sm" onClick={() => act(d.id, 'reject')}>Rejeter</button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
