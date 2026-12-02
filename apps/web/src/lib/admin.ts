'use client';
import { useCallback, useEffect, useState } from 'react';

const cookie = (name: string) => document.cookie.split('; ').find((c) => c.startsWith(name + '='))?.split('=')[1] ?? '';

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

/** Appel à l'API d'administration via le proxy /api : cookie de session + en-tête CSRF. */
export async function adm<T = any>(path: string, opts: { method?: string; body?: unknown; form?: FormData } = {}): Promise<T> {
  const headers: Record<string, string> = { 'X-CSRF-Token': decodeURIComponent(cookie('aide_csrf')) };
  if (!opts.form) headers['Content-Type'] = 'application/json';
  const r = await fetch(`/api${path}`, {
    method: opts.method ?? (opts.body || opts.form ? 'POST' : 'GET'),
    credentials: 'include',
    headers,
    body: opts.form ?? (opts.body !== undefined ? JSON.stringify(opts.body) : undefined),
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new ApiError(r.status, Array.isArray(data.message) ? data.message.join(', ') : data.message ?? r.statusText);
  return data as T;
}

/** Charge une ressource et expose reload() ; redirige vers la connexion si la session a expiré. */
export function useLoad<T>(path: string) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    try { setData(await adm<T>(path)); setError(''); }
    catch (e) {
      if (e instanceof ApiError && e.status === 401) window.location.href = '/admin/login';
      else setError((e as Error).message);
    }
  }, [path]);
  useEffect(() => { void load(); }, [load]);
  return { data, error, reload: load };
}
