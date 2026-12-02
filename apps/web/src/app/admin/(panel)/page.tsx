'use client';
import Link from 'next/link';
import { useLoad } from '@/lib/admin';

interface Dash { projects: number; news: number; messages: number; newMessages: number; partnerships: number; donations: Record<string, number> | null; recent: { id: string; action: string; createdAt: string; user: { name: string } | null }[] }

export default function Dashboard() {
  const { data, error } = useLoad<Dash>('/admin/dashboard');
  if (error) return <p role="alert" className="text-red-700">{error}</p>;
  if (!data) return <p className="text-ink-muted">Chargement…</p>;
  const tile = (label: string, value: number | string, href?: string) => {
    const inner = (<><div className="font-display text-3xl font-bold">{value}</div><div className="text-sm text-ink-muted">{label}</div></>);
    return href ? <Link href={href} className="card no-underline hover:border-brand">{inner}</Link> : <div className="card">{inner}</div>;
  };
  return (
    <div className="grid gap-8">
      <h1 className="text-3xl">Tableau de bord</h1>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {tile('Messages à traiter', data.newMessages, '/admin/inbox')}
        {tile('Demandes de partenariat à traiter', data.partnerships, '/admin/inbox')}
        {tile('Projets', data.projects, '/admin/content/projects')}
        {tile('Actualités', data.news, '/admin/content/news')}
        {data.donations && tile('Dons à vérifier', data.donations.PENDING_VERIFICATION ?? 0, '/admin/donations')}
        {data.donations && tile('Dons confirmés', data.donations.CONFIRMED ?? 0, '/admin/donations')}
      </div>
      <section>
        <h2 className="mb-3 text-xl">Dernières opérations</h2>
        <ul className="card grid gap-2 text-sm">
          {data.recent.length === 0 && <li className="text-ink-muted">Aucune opération.</li>}
          {data.recent.map((r) => <li key={r.id}><time className="text-ink-muted">{new Date(r.createdAt).toLocaleString('fr-FR')}</time> · {r.user?.name ?? 'Système'} · {r.action}</li>)}
        </ul>
      </section>
    </div>
  );
}
