'use client';
import { useRef, useState } from 'react';
import type { Dict } from '@/i18n/getDict';
import type { Locale } from '@/i18n/config';
import { compact, postJson } from '@/lib/client';
import { WHATSAPP_URL } from '@/lib/site';

type State = 'idle' | 'sending' | 'ok' | 'error';

function Field({ id, label, type = 'text', required, auto, ltr }: { id: string; label: string; type?: string; required?: boolean; auto?: string; ltr?: boolean }) {
  return (
    <div className="fld">
      <label htmlFor={id}>{label}{required ? ' *' : ''}</label>
      <input id={id} name={id} type={type} required={required} autoComplete={auto} dir={ltr ? 'ltr' : undefined} maxLength={200} />
    </div>
  );
}

function Status({ state, t, okText }: { state: State; t: Dict; okText: string }) {
  return (
    <div aria-live="polite" className="min-h-[1.4em] text-sm font-semibold">
      {state === 'sending' && <span className="text-ink-muted">{t.sending}</span>}
      {state === 'ok' && <span className="text-leaf">{okText}</span>}
      {state === 'error' && <span className="text-red-700">{t.errorSend} <a className="underline" href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">{t.waCta}</a></span>}
    </div>
  );
}

/** Champ piège invisible pour les robots + chronomètre de remplissage (anti-spam, PRD §10). */
function Trap() {
  return <div aria-hidden="true" className="absolute -start-[9999px] h-0 w-0 overflow-hidden"><input name="website" tabIndex={-1} autoComplete="off" /></div>;
}

export function ContactForm({ t, locale }: { t: Dict; locale: Locale }) {
  const [state, setState] = useState<State>('idle');
  const started = useRef(Date.now());
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    setState('sending');
    const r = await postJson('/api/public/contact', compact({
      fullName: f.get('fullName'), email: f.get('email'), phone: f.get('phone'), organization: f.get('organization'),
      subject: f.get('subject'), message: f.get('message'), consent: f.get('consent') === 'on', locale,
      website: f.get('website'), startedAt: started.current,
    }));
    setState(r.ok ? 'ok' : 'error');
    if (r.ok) form.reset();
  }
  return (
    <form onSubmit={submit} className="card relative grid gap-4 !p-6">
      <h2 className="text-xl">{t.contact.fT}</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="fullName" label={t.f.name} required auto="name" />
        <Field id="email" label={t.f.email} type="email" required auto="email" ltr />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="phone" label={t.f.phone} type="tel" auto="tel" ltr />
        <Field id="organization" label={t.f.org} auto="organization" />
      </div>
      <Field id="subject" label={t.f.subject} required />
      <div className="fld"><label htmlFor="message">{t.f.message} *</label><textarea id="message" name="message" required minLength={10} maxLength={5000} /></div>
      <label className="flex items-start gap-2.5 text-sm"><input type="checkbox" name="consent" required className="mt-1 h-5 w-5 accent-brand" /><span>{t.f.consent}</span></label>
      <Trap />
      <button className="btn w-fit" disabled={state === 'sending'}>{t.contact.send}</button>
      <Status state={state} t={t} okText={t.okContact} />
    </form>
  );
}

export function PartnerForm({ t, locale }: { t: Dict; locale: Locale }) {
  const [state, setState] = useState<State>('idle');
  const started = useRef(Date.now());
  const p = t.partner;
  const interests = [...(['health', 'education', 'water', 'food', 'protection'] as const).map((k) => t.dom[k][0]), p.other];
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    setState('sending');
    const r = await postJson('/api/public/partnership', compact({
      organization: f.get('organization'), contactName: f.get('contactName'), email: f.get('email'), phone: f.get('phone'),
      orgType: f.get('orgType'), interest: f.get('interest'), message: f.get('message'), consent: f.get('consent') === 'on', locale,
      website: f.get('website'), startedAt: started.current,
    }));
    setState(r.ok ? 'ok' : 'error');
    if (r.ok) form.reset();
  }
  return (
    <form onSubmit={submit} className="card relative grid gap-4 !p-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="organization" label={p.org} required auto="organization" />
        <Field id="contactName" label={p.contact} required auto="name" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="email" label={t.f.email} type="email" required auto="email" ltr />
        <Field id="phone" label={t.f.phone} type="tel" auto="tel" ltr />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="fld"><label htmlFor="orgType">{p.type} *</label><select id="orgType" name="orgType" required>{p.types.map((o) => <option key={o}>{o}</option>)}</select></div>
        <div className="fld"><label htmlFor="interest">{p.interest} *</label><select id="interest" name="interest" required>{interests.map((o) => <option key={o}>{o}</option>)}</select></div>
      </div>
      <div className="fld"><label htmlFor="message">{p.msg} *</label><textarea id="message" name="message" required minLength={10} maxLength={5000} /></div>
      <label className="flex items-start gap-2.5 text-sm"><input type="checkbox" name="consent" required className="mt-1 h-5 w-5 accent-brand" /><span>{t.f.consent}</span></label>
      <Trap />
      <button className="btn w-fit" disabled={state === 'sending'}>{p.send}</button>
      <Status state={state} t={t} okText={t.okPartner} />
    </form>
  );
}
