'use client';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { adm, useLoad } from '@/lib/admin';

const TYPE_LABELS: Record<string, string> = { news: 'Actualités', projects: 'Projets', pages: 'Pages', partners: 'Partenaires', documents: 'Publications' };
const LOCALES = ['fr', 'en', 'ar'] as const;
const ST: Record<string, string> = { DRAFT: 'Brouillon', REVIEW: 'À relire', PUBLISHED: 'Publié', SCHEDULED: 'Programmé', ARCHIVED: 'Archivé' };

interface Row {
  id: string; status?: string; key?: string; name?: string; reference?: string; kind?: string; visible?: boolean;
  translations: { locale: string; status: string; title: string }[];
}

export default function ContentList() {
  const { type } = useParams<{ type: string }>();
  const { data, error, reload } = useLoad<Row[]>(`/admin/content/${type}`);
  const title = (r: Row) => r.translations.find((t) => t.locale === 'fr')?.title ?? r.translations[0]?.title ?? r.name ?? r.reference ?? r.key ?? r.id;

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl">{TYPE_LABELS[type] ?? type}</h1>
        <Link className="btn" href={`/admin/content/${type}/new`}>Nouveau</Link>
      </div>
      {error && <p role="alert" className="text-red-700">{error}</p>}
      {!data ? <p className="text-ink-muted">Chargement…</p> : data.length === 0 ? <p className="card text-ink-muted">Rien pour le moment.</p> : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] border-collapse text-sm">
            <thead><tr className="border-b border-paper-line text-start text-ink-muted"><th className="p-2 text-start">Titre</th><th className="p-2 text-start">Statut</th><th className="p-2 text-start">Traductions</th><th /></tr></thead>
            <tbody>
              {data.map((r) => (
                <tr key={r.id} className="border-b border-paper-line">
                  <td className="p-2 font-medium"><Link className="text-brand hover:underline" href={`/admin/content/${type}/${r.id}`}>{title(r)}</Link></td>
                  <td className="p-2">{r.status ? ST[r.status] : r.visible === undefined ? '' : r.visible ? 'Visible' : 'Masqué'}</td>
                  <td className="p-2">
                    <div className="flex gap-1">{LOCALES.map((l) => {
                      const t = r.translations.find((x) => x.locale === l);
                      return <span key={l} title={t ? ST[t.status] ?? t.status : 'Manquante'} className={`rounded px-1.5 py-0.5 text-xs font-bold ${!t ? 'bg-red-100 text-red-800' : t.status === 'PUBLISHED' ? 'bg-leaf-soft text-leaf' : 'bg-amber-100 text-amber-900'}`}>{l.toUpperCase()}</span>;
                    })}</div>
                  </td>
                  <td className="p-2 text-end">
                    <button className="text-red-700 underline" onClick={async () => { if (window.confirm('Supprimer définitivement ?')) { await adm(`/admin/content/${type}/${r.id}`, { method: 'DELETE' }); void reload(); } }}>Supprimer</button>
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
