'use client';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { adm } from '@/lib/admin';
import { RichEditor } from '@/components/admin/RichEditor';
import { MediaField } from '@/components/admin/MediaField';

type Kind = 'text' | 'number' | 'date' | 'datetime' | 'select' | 'checkbox' | 'tags' | 'image' | 'file';
interface F { name: string; label: string; kind: Kind; options?: [string, string][]; required?: boolean }

const PUBLISH: [string, string][] = [['DRAFT', 'Brouillon'], ['REVIEW', 'À relire'], ['PUBLISHED', 'Publié'], ['SCHEDULED', 'Programmé'], ['ARCHIVED', 'Archivé']];
const DOMAINS: [string, string][] = [['HEALTH', 'Santé et nutrition'], ['EDUCATION', 'Éducation'], ['WATER', 'Eau, hygiène et assainissement'], ['FOOD', 'Sécurité alimentaire'], ['PROTECTION', 'Protection et cohésion sociale']];

/** Champs communs à toutes les langues, par type de contenu. */
const BASE: Record<string, F[]> = {
  news: [
    { name: 'status', label: 'Statut de l’article', kind: 'select', options: PUBLISH },
    { name: 'scheduledAt', label: 'Publication programmée', kind: 'datetime' },
    { name: 'categoryId', label: 'Catégorie', kind: 'select', options: [] },
    { name: 'mainImageId', label: 'Image principale', kind: 'image' },
    { name: 'tags', label: 'Mots-clés (séparés par des virgules)', kind: 'tags' },
  ],
  projects: [
    { name: 'reference', label: 'Référence', kind: 'text', required: true },
    { name: 'domain', label: 'Domaine', kind: 'select', options: DOMAINS },
    { name: 'status', label: 'Statut', kind: 'select', options: [['PREPARATION', 'En préparation'], ['ONGOING', 'En cours'], ['COMPLETED', 'Terminé'], ['SUSPENDED', 'Suspendu']] },
    { name: 'location', label: 'Localisation', kind: 'text' },
    { name: 'startDate', label: 'Début', kind: 'date' },
    { name: 'endDate', label: 'Fin', kind: 'date' },
    { name: 'budget', label: 'Budget', kind: 'number' },
    { name: 'budgetCurrency', label: 'Devise du budget', kind: 'select', options: [['XAF', 'XAF'], ['EUR', 'EUR'], ['USD', 'USD']] },
    { name: 'visible', label: 'Visible sur le site public', kind: 'checkbox' },
  ],
  pages: [
    { name: 'key', label: 'Clé de la page (home, about, mission, privacy)', kind: 'text', required: true },
    { name: 'status', label: 'Statut', kind: 'select', options: PUBLISH },
  ],
  partners: [
    { name: 'name', label: 'Nom du partenaire', kind: 'text', required: true },
    { name: 'websiteUrl', label: 'Site web', kind: 'text' },
    { name: 'logoId', label: 'Logo', kind: 'image' },
    { name: 'sortOrder', label: 'Ordre d’affichage', kind: 'number' },
    { name: 'visible', label: 'Afficher (avec l’accord du partenaire)', kind: 'checkbox' },
  ],
  documents: [
    { name: 'mediaId', label: 'Fichier PDF', kind: 'file' },
    { name: 'kind', label: 'Type', kind: 'select', options: [['REPORT', 'Rapport'], ['PUBLICATION', 'Publication'], ['LEGAL', 'Document juridique'], ['OTHER', 'Autre']] },
    { name: 'year', label: 'Année', kind: 'number' },
    { name: 'status', label: 'Statut', kind: 'select', options: PUBLISH },
  ],
};

const T_STATUS: [string, string][] = [['DRAFT', 'Brouillon'], ['REVIEW', 'À relire'], ['PUBLISHED', 'Publié']];
const LOCALES: [string, string][] = [['fr', 'Français'], ['en', 'English'], ['ar', 'العربية']];

interface Tr { title: string; slug: string; summary: string; body: string; seoTitle: string; seoDescription: string; status: string; data: { objectives?: string; results?: string } }
const emptyTr = (): Tr => ({ title: '', slug: '', summary: '', body: '', seoTitle: '', seoDescription: '', status: 'DRAFT', data: {} });

const toInput = (kind: Kind, v: any) => {
  if (v === null || v === undefined) return kind === 'checkbox' ? false : kind === 'tags' ? '' : '';
  if (kind === 'date') return String(v).slice(0, 10);
  if (kind === 'datetime') return String(v).slice(0, 16);
  if (kind === 'tags') return (v as string[]).join(', ');
  return v;
};

export default function Editor() {
  const { type, id } = useParams<{ type: string; id: string }>();
  const router = useRouter();
  const isNew = id === 'new';
  const fields = BASE[type] ?? [];
  const [base, setBase] = useState<Record<string, any>>({});
  const [trs, setTrs] = useState<Record<string, Tr>>({ fr: emptyTr(), en: emptyTr(), ar: emptyTr() });
  const [locale, setLocale] = useState('fr');
  const [cats, setCats] = useState<[string, string][]>([]);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [extras, setExtras] = useState<{ indicators: any[]; activities: any[] }>({ indicators: [], activities: [] });

  async function load() {
    const row = await adm<any>(`/admin/content/${type}/${id}`);
    const b: Record<string, any> = {};
    for (const f of fields) b[f.name] = toInput(f.kind, row[f.name]);
    setBase(b);
    const t: Record<string, Tr> = { fr: emptyTr(), en: emptyTr(), ar: emptyTr() };
    for (const x of row.translations) t[x.locale] = { title: x.title, slug: x.slug ?? '', summary: x.summary ?? '', body: x.body ?? '', seoTitle: x.seoTitle ?? '', seoDescription: x.seoDescription ?? '', status: x.status, data: x.data ?? {} };
    setTrs(t);
    setExtras({ indicators: row.indicators ?? [], activities: row.activities ?? [] });
  }
  useEffect(() => {
    if (!isNew) load().catch((e) => setErr(e.message));
    if (type === 'news') adm<{ id: string; key: string }[]>('/admin/categories').then((c) => setCats(c.map((x) => [x.id, x.key]))).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, type]);

  const payloadBase = () => {
    const out: Record<string, any> = {};
    for (const f of fields) {
      const v = base[f.name];
      if (v === undefined) continue;
      out[f.name] = f.kind === 'tags' ? String(v).split(',').map((s) => s.trim()).filter(Boolean)
        : f.kind === 'number' ? (v === '' ? null : Number(v))
        : f.kind === 'date' || f.kind === 'datetime' ? (v ? new Date(v).toISOString() : null) : v;
    }
    return out;
  };
  const payloadTr = (l: string) => {
    const t = trs[l];
    return { locale: l, title: t.title, slug: t.slug || undefined, summary: t.summary || undefined, body: t.body || undefined, seoTitle: t.seoTitle || undefined, seoDescription: t.seoDescription || undefined, status: t.status, data: Object.keys(t.data).length ? t.data : undefined };
  };

  async function save() {
    setErr(''); setMsg('');
    try {
      let rid = id;
      if (isNew) {
        const created = await adm<{ id: string }>(`/admin/content/${type}`, { body: { base: payloadBase() } });
        rid = created.id;
      } else await adm(`/admin/content/${type}/${id}`, { method: 'PUT', body: { base: payloadBase() } });
      for (const [l] of LOCALES) if (trs[l].title.trim()) await adm(`/admin/content/${type}/${rid}/translations/${l}`, { method: 'PUT', body: payloadTr(l) });
      setMsg('Enregistré.');
      if (isNew) router.replace(`/admin/content/${type}/${rid}`);
      else await load();
    } catch (e) { setErr((e as Error).message); }
  }

  const setTr = (patch: Partial<Tr>) => setTrs((s) => ({ ...s, [locale]: { ...s[locale], ...patch } }));
  const t = trs[locale];
  const rtl = locale === 'ar';
  const hasBody = type !== 'partners' && type !== 'documents';

  return (
    <div className="grid max-w-3xl gap-6">
      <h1 className="text-3xl">{isNew ? 'Nouveau' : 'Modifier'}</h1>

      <section className="card grid gap-4 sm:grid-cols-2">
        {fields.map((f) => {
          const v = base[f.name] ?? (f.kind === 'checkbox' ? false : '');
          const set = (x: any) => setBase((s) => ({ ...s, [f.name]: x }));
          if (f.kind === 'image') return <MediaField key={f.name} label={f.label} value={v} onChange={(m) => set(m)} accept="image/jpeg,image/png,image/webp" />;
          if (f.kind === 'file') return <MediaField key={f.name} label={f.label} value={v} onChange={(m) => set(m)} accept="application/pdf" />;
          if (f.kind === 'checkbox') return <label key={f.name} className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" className="h-5 w-5 accent-brand" checked={!!v} onChange={(e) => set(e.target.checked)} />{f.label}</label>;
          const opts = f.name === 'categoryId' ? [['', '—'] as [string, string], ...cats] : f.options;
          return (
            <div key={f.name} className="fld">
              <label htmlFor={`b-${f.name}`}>{f.label}</label>
              {f.kind === 'select' ? (
                <select id={`b-${f.name}`} value={v} onChange={(e) => set(e.target.value)}>{!v && <option value="" />}{opts?.map(([val, lab]) => <option key={val} value={val}>{lab}</option>)}</select>
              ) : (
                <input id={`b-${f.name}`} type={f.kind === 'number' ? 'number' : f.kind === 'date' ? 'date' : f.kind === 'datetime' ? 'datetime-local' : 'text'} value={v} required={f.required} onChange={(e) => set(e.target.value)} />
              )}
            </div>
          );
        })}
      </section>

      <section className="card grid gap-4">
        <div role="tablist" className="flex gap-1">
          {LOCALES.map(([l, name]) => (
            <button key={l} role="tab" aria-selected={locale === l} onClick={() => setLocale(l)}
              className={`rounded-lg px-4 py-2 text-sm font-semibold ${locale === l ? 'bg-brand text-white' : 'bg-paper-alt text-ink-muted'}`}>
              {name} {trs[l].title ? (trs[l].status === 'PUBLISHED' ? '✓' : '•') : '○'}
            </button>
          ))}
        </div>
        <div className="grid gap-4" dir={rtl ? 'rtl' : 'ltr'}>
          <div className="fld"><label htmlFor="t-title">Titre</label><input id="t-title" value={t.title} onChange={(e) => setTr({ title: e.target.value })} /></div>
          <div className="fld"><label htmlFor="t-slug">Lien de la page (laissez vide pour le générer)</label><input id="t-slug" dir="ltr" value={t.slug} onChange={(e) => setTr({ slug: e.target.value })} /></div>
          <div className="fld"><label htmlFor="t-sum">Résumé</label><textarea id="t-sum" className="!min-h-[80px]" value={t.summary} onChange={(e) => setTr({ summary: e.target.value })} /></div>
          {hasBody && <div className="fld"><label>Contenu</label><RichEditor value={t.body} onChange={(h) => setTr({ body: h })} rtl={rtl} /></div>}
          {type === 'projects' && (
            <>
              <div className="fld"><label htmlFor="t-obj">Objectifs</label><textarea id="t-obj" value={t.data.objectives ?? ''} onChange={(e) => setTr({ data: { ...t.data, objectives: e.target.value } })} /></div>
              <div className="fld"><label htmlFor="t-res">Résultats validés</label><textarea id="t-res" value={t.data.results ?? ''} onChange={(e) => setTr({ data: { ...t.data, results: e.target.value } })} /></div>
            </>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="fld"><label htmlFor="t-st">Statut de cette traduction</label><select id="t-st" value={t.status} onChange={(e) => setTr({ status: e.target.value })}>{T_STATUS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="fld"><label htmlFor="t-seot">Titre SEO (70 car. max)</label><input id="t-seot" maxLength={70} value={t.seoTitle} onChange={(e) => setTr({ seoTitle: e.target.value })} /></div>
            <div className="fld"><label htmlFor="t-seod">Description SEO (170 car. max)</label><input id="t-seod" maxLength={170} value={t.seoDescription} onChange={(e) => setTr({ seoDescription: e.target.value })} /></div>
          </div>
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <button className="btn" onClick={save}>Enregistrer</button>
        {msg && <span className="font-semibold text-leaf">{msg}</span>}
        {err && <span role="alert" className="font-semibold text-red-700">{err}</span>}
      </div>

      {type === 'projects' && !isNew && <ProjectExtras id={id} extras={extras} reload={load} />}
    </div>
  );
}

function ProjectExtras({ id, extras, reload }: { id: string; extras: { indicators: any[]; activities: any[] }; reload: () => Promise<void> }) {
  const [err, setErr] = useState('');
  const run = async (fn: () => Promise<unknown>) => { setErr(''); try { await fn(); await reload(); } catch (e) { setErr((e as Error).message); } };
  return (
    <section className="grid gap-6">
      {err && <p role="alert" className="text-red-700">{err}</p>}
      <div className="card grid gap-3">
        <h2 className="text-xl">Indicateurs</h2>
        <p className="text-sm text-ink-muted">Seuls les indicateurs cochés « validé » sont visibles sur le site public.</p>
        {extras.indicators.map((i) => (
          <div key={i.id} className="flex flex-wrap items-center gap-3 border-b border-paper-line pb-2 text-sm">
            <b className="min-w-0 flex-1">{i.label}</b><span>{i.value ?? '–'} / {i.target ?? '–'} {i.unit}</span>
            <label className="flex items-center gap-1.5"><input type="checkbox" checked={i.validated} onChange={(e) => run(() => adm(`/admin/indicators/${i.id}`, { method: 'PATCH', body: { validated: e.target.checked } }))} />validé</label>
            <button className="text-red-700 underline" onClick={() => run(() => adm(`/admin/indicators/${i.id}`, { method: 'DELETE' }))}>Supprimer</button>
          </div>
        ))}
        <form className="grid gap-2 sm:grid-cols-[2fr_1fr_1fr_1fr_auto]" onSubmit={(e) => {
          e.preventDefault();
          const form = e.currentTarget; const f = new FormData(form);
          void run(async () => {
            await adm(`/admin/projects/${id}/indicators`, { body: { label: f.get('label'), unit: f.get('unit') || undefined, target: f.get('target') ? Number(f.get('target')) : undefined, value: f.get('value') ? Number(f.get('value')) : undefined } });
            form.reset();
          });
        }}>
          <input name="label" placeholder="Libellé" required className="rounded-lg border border-paper-line px-2 py-2" />
          <input name="unit" placeholder="Unité" className="rounded-lg border border-paper-line px-2 py-2" />
          <input name="target" type="number" step="any" placeholder="Cible" className="rounded-lg border border-paper-line px-2 py-2" />
          <input name="value" type="number" step="any" placeholder="Valeur" className="rounded-lg border border-paper-line px-2 py-2" />
          <button className="btn !py-2">Ajouter</button>
        </form>
      </div>
      <div className="card grid gap-3">
        <h2 className="text-xl">Activités</h2>
        {extras.activities.map((a) => (
          <div key={a.id} className="flex items-center gap-3 border-b border-paper-line pb-2 text-sm">
            <span className="flex-1">{a.title}</span>
            <button className="text-red-700 underline" onClick={() => run(() => adm(`/admin/activities/${a.id}`, { method: 'DELETE' }))}>Supprimer</button>
          </div>
        ))}
        <form className="flex gap-2" onSubmit={(e) => {
          e.preventDefault();
          const form = e.currentTarget; const f = new FormData(form);
          void run(async () => { await adm(`/admin/projects/${id}/activities`, { body: { title: f.get('title') } }); form.reset(); });
        }}>
          <input name="title" placeholder="Nouvelle activité" required className="flex-1 rounded-lg border border-paper-line px-2 py-2" />
          <button className="btn !py-2">Ajouter</button>
        </form>
      </div>
    </section>
  );
}
