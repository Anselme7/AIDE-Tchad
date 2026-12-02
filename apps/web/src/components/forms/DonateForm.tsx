'use client';
import { useRef, useState } from 'react';
import type { Dict } from '@/i18n/getDict';
import type { Locale } from '@/i18n/config';
import { compact, postJson } from '@/lib/client';
import { WHATSAPP_URL } from '@/lib/site';

type State = 'idle' | 'sending' | 'ok' | 'error' | 'unavailable';
export interface Target { value: string; label: string } // "p:<id>" projet, "d:<DOMAIN>" domaine

const DOMAIN_VALUES = ['HEALTH', 'EDUCATION', 'WATER', 'FOOD', 'PROTECTION'];

function parseTarget(v: FormDataEntryValue | null) {
  const s = String(v ?? '');
  if (s.startsWith('p:')) return { projectId: s.slice(2) };
  if (s.startsWith('d:')) return { domain: s.slice(2) };
  return {};
}

export function DonateForm({ t, locale, projects }: { t: Dict; locale: Locale; projects: Target[] }) {
  const d = t.donate;
  const [tab, setTab] = useState<'a' | 'b'>('a');
  const [state, setState] = useState<State>('idle');
  const [anon, setAnon] = useState(false);
  const started = useRef(Date.now());
  const today = new Date().toISOString().slice(0, 10);
  const targets: Target[] = [
    { value: '', label: d.projDef },
    ...DOMAIN_VALUES.map((v, i) => ({ value: `d:${v}`, label: t.dom[(['health', 'education', 'water', 'food', 'protection'] as const)[i]][0] })),
    ...projects,
  ];

  async function declare(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    setState('sending');
    let proofMediaId: string | undefined;
    const file = f.get('proof') as File | null;
    if (file && file.size > 0) {
      try {
        const up = new FormData();
        up.append('file', file);
        const r = await fetch('/api/public/donations/proof', { method: 'POST', body: up });
        if (!r.ok) throw new Error();
        proofMediaId = (await r.json()).id;
      } catch { setState('error'); return; }
    }
    const r = await postJson('/api/public/donations/declare', compact({
      donorName: anon ? undefined : f.get('donorName'), anonymous: anon, contact: f.get('contact'),
      amount: Number(f.get('amount')), currency: f.get('currency'), method: f.get('method'),
      donatedAt: f.get('donatedAt'), reference: f.get('reference'), ...parseTarget(f.get('target')),
      proofMediaId, consent: f.get('consent') === 'on', website: f.get('website'), startedAt: started.current,
    }));
    setState(r.ok ? 'ok' : 'error');
    if (r.ok) { form.reset(); setAnon(false); }
  }

  async function online(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setState('sending');
    const r = await postJson('/api/public/donations/online', compact({
      donorName: anon ? undefined : f.get('donorName'), anonymous: anon, contact: f.get('contact'),
      amount: Number(f.get('amount')), currency: f.get('currency'), ...parseTarget(f.get('target')),
      consent: f.get('consent') === 'on', locale,
    }));
    if (r.ok && r.data.redirectUrl) { window.location.href = r.data.redirectUrl; return; } // page de paiement hébergée par le prestataire
    setState(r.status === 503 ? 'unavailable' : 'error');
  }

  const amount = (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="fld"><label htmlFor="amount">{d.amount} *</label><input id="amount" name="amount" type="number" min="1" step="any" inputMode="decimal" dir="ltr" required /></div>
      <div className="fld"><label htmlFor="currency">{d.cur} *</label><select id="currency" name="currency"><option value="XAF">XAF (FCFA)</option><option value="EUR">EUR</option><option value="USD">USD</option></select></div>
    </div>
  );
  const donor = (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="fld"><label htmlFor="donorName">{d.donor}</label><input id="donorName" name="donorName" disabled={anon} autoComplete="name" /></div>
        <div className="fld"><label htmlFor="contact">{d.contact}</label><input id="contact" name="contact" dir="ltr" autoComplete="email" /></div>
      </div>
      <label className="flex items-center gap-2.5 text-sm"><input type="checkbox" checked={anon} onChange={(e) => setAnon(e.target.checked)} className="h-5 w-5 accent-brand" />{d.anon}</label>
    </>
  );
  const target = (
    <div className="fld"><label htmlFor="target">{d.proj}</label><select id="target" name="target">{targets.map((x) => <option key={x.value} value={x.value}>{x.label}</option>)}</select></div>
  );
  const consent = <label className="flex items-start gap-2.5 text-sm"><input type="checkbox" name="consent" required className="mt-1 h-5 w-5 accent-brand" /><span>{t.f.consent}</span></label>;
  const status = (
    <div aria-live="polite" className="min-h-[1.4em] text-sm font-semibold">
      {state === 'sending' && <span className="text-ink-muted">{t.sending}</span>}
      {state === 'ok' && <span className="text-leaf">{t.okDonate}</span>}
      {state === 'unavailable' && <span className="text-amber-800">{t.payUnavailable}</span>}
      {state === 'error' && <span className="text-red-700">{t.errorSend} <a className="underline" href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">{t.waCta}</a></span>}
    </div>
  );

  return (
    <div>
      <div role="tablist" className="mb-6 inline-flex flex-wrap gap-1 rounded-xl border border-paper-line bg-white p-1">
        {(['a', 'b'] as const).map((k, i) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => { setTab(k); setState('idle'); }}
            className={`rounded-lg px-4 py-2.5 text-[.95rem] font-semibold ${tab === k ? 'bg-brand text-white' : 'text-ink-muted'}`}>{d.tab[i]}</button>
        ))}
      </div>

      {tab === 'a' ? (
        <div className="grid items-start gap-9 md:grid-cols-[1.25fr_.75fr]">
          <form onSubmit={declare} className="card relative grid gap-4 !p-6">
            {donor}{amount}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="fld"><label htmlFor="method">{d.method} *</label><select id="method" name="method" required>{d.methods.map((m) => <option key={m}>{m}</option>)}</select></div>
              <div className="fld"><label htmlFor="donatedAt">{d.date} *</label><input id="donatedAt" name="donatedAt" type="date" max={today} defaultValue={today} dir="ltr" required /></div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="fld"><label htmlFor="reference">{d.ref}</label><input id="reference" name="reference" dir="ltr" maxLength={120} /></div>
              {target}
            </div>
            <div className="fld"><label htmlFor="proof">{d.proof}</label><input id="proof" name="proof" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" /></div>
            {consent}
            <div aria-hidden="true" className="absolute -start-[9999px] h-0 w-0 overflow-hidden"><input name="website" tabIndex={-1} autoComplete="off" /></div>
            <button className="btn w-fit" disabled={state === 'sending'}>{d.send}</button>
            {status}
          </form>
          <div className="grid gap-4">
            <div className="card"><h3 className="mb-2 text-base">{d.how}</h3><ul className="list-disc ps-5 text-[.95rem] text-ink-muted"><li>{d.how1}</li><li>{d.how2}</li><li>{d.how3}</li></ul></div>
            <div className="card text-[.95rem] text-ink-muted">{d.bank}</div>
          </div>
        </div>
      ) : (
        <form onSubmit={online} className="card grid max-w-[640px] gap-4 !p-7">
          <h2 className="text-xl">{d.onT}</h2>
          <p className="text-ink-muted">{d.onP}</p>
          {donor}{amount}{target}{consent}
          <button className="btn w-fit" disabled={state === 'sending'}>{d.onB}</button>
          {status}
        </form>
      )}
    </div>
  );
}
