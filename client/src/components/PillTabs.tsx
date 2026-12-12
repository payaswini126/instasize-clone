import { useLayoutEffect, useRef, useState } from 'react';

/** Segmented pill toggle with a sliding indicator (restyled take on 21st.dev "animated tabs", own code). */
export function PillTabs<T extends string>({ tabs, value, onChange, label, idPrefix, mode = 'radio' }: {
  tabs: { id: T; label: string }[]; value: T; onChange: (v: T) => void; label: string; idPrefix: string; mode?: 'tabs' | 'radio';
}) {
  const isTabs = mode === 'tabs';
  const wrap = useRef<HTMLDivElement>(null);
  const [ind, setInd] = useState({ x: 0, w: 0 });
  useLayoutEffect(() => {
    const el = wrap.current?.querySelector<HTMLButtonElement>(`[data-id="${value}"]`);
    if (el) setInd({ x: el.offsetLeft, w: el.offsetWidth });
  }, [value, tabs.length]);
  return (
    <div className="pills" role={isTabs ? 'tablist' : 'radiogroup'} aria-label={label} ref={wrap}>
      <span className="pills__ind" style={{ transform: `translateX(${ind.x}px)`, width: ind.w }} aria-hidden="true" />
      {tabs.map((t) => (
        <button key={t.id} type="button" role={isTabs ? 'tab' : 'radio'} id={`${idPrefix}-tab-${t.id.replace(/\W/g, '-')}`}
          aria-controls={isTabs ? `${idPrefix}-panel` : undefined} data-id={t.id}
          aria-selected={isTabs ? value === t.id : undefined} aria-checked={isTabs ? undefined : value === t.id} tabIndex={value === t.id ? 0 : -1} className={`pills__btn ${value === t.id ? 'is-on' : ''}`}
          onClick={() => onChange(t.id)}
          onKeyDown={(e) => {
            const i = tabs.findIndex((x) => x.id === value);
            if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
              const n = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
              onChange(n.id);
              wrap.current?.querySelector<HTMLButtonElement>(`[data-id="${n.id}"]`)?.focus();
            }
          }}>
          {t.label}
        </button>
      ))}
    </div>
  );
}
