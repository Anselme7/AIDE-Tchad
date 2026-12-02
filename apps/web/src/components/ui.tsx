import type { Dict } from '@/i18n/getDict';

const PATHS: Record<string, string> = {
  health: 'M12 21s-7-4.5-9.3-9A5.2 5.2 0 0 1 12 6.6 5.2 5.2 0 0 1 21.3 12C19 16.5 12 21 12 21zM12 10v4M10 12h4',
  education: 'M12 7v13M12 7c-1.5-1.8-4-2.5-8-2.5V18c4 0 6.5.7 8 2.5 1.5-1.8 4-2.5 8-2.5V4.5c-4 0-6.5.7-8 2.5z',
  water: 'M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z',
  food: 'M12 21v-9M12 12c0-3-2-5-5-5 0 3 2 5 5 5zM12 14c0-3 2-5 5-5 0 3-2 5-5 5zM12 8V3',
  protection: 'M12 3l8 3v6c0 4.5-3.2 8-8 9-4.8-1-8-4.5-8-9V6zM9 12l2 2 4-4',
  doc: 'M7 3h7l4 4v14H7zM14 3v4h4M10 12h5M10 16h5',
  news: 'M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2M8 9h5M8 13h5',
  team: 'M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6M15 14.5c3 0 6 1.5 6 5.5M9 5a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM17 6.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z',
  folder: 'M3 6h6l2 2h10v11H3z',
};

export function Icon({ name, className = 'h-6 w-6' }: { name: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d={PATHS[name]} />
    </svg>
  );
}

export const Arrow = () => <span aria-hidden="true" className="inline-block rtl:-scale-x-100">→</span>;

export function PageHead({ eyebrow, title, intro }: { eyebrow: string; title: string; intro?: string | null }) {
  return (
    <div className="border-b border-paper-line bg-paper-alt py-10 md:py-14">
      <div className="wrap">
        <span className="eyebrow">{eyebrow}</span>
        <h1 className="mt-2 text-4xl md:text-5xl">{title}</h1>
        {intro && <p className="mt-4 max-w-[62ch] text-lg text-ink-muted">{intro}</p>}
      </div>
    </div>
  );
}

export function Empty({ icon, title, text }: { icon: string; title: string; text: string }) {
  return (
    <div className="grid justify-items-center gap-2 rounded-2xl border-[1.5px] border-dashed border-paper-line bg-white p-10 text-center">
      <div className="grid h-14 w-14 place-items-center rounded-full bg-leaf-soft text-leaf"><Icon name={icon} /></div>
      <h2 className="mt-1 text-xl">{title}</h2>
      <p className="max-w-[46ch] text-ink-muted">{text}</p>
    </div>
  );
}

export function DomainRows({ t }: { t: Dict }) {
  const keys = ['health', 'education', 'water', 'food', 'protection'] as const;
  return (
    <div className="border-t border-paper-line">
      {keys.map((k) => (
        <div key={k} className="grid grid-cols-[48px_minmax(0,1fr)] gap-4 border-b border-paper-line py-5">
          <div className="grid h-12 w-12 place-items-center rounded-xl bg-leaf-soft text-leaf"><Icon name={k} className="h-[26px] w-[26px]" /></div>
          <div>
            <h3 className="text-lg">{t.dom[k][0]}</h3>
            <p className="mt-1 text-ink-muted">{t.dom[k][1]}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

export function FallbackNote({ t, show }: { t: Dict; show: boolean }) {
  return show ? <p className="mb-6 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900">{t.fallback}</p> : null;
}
