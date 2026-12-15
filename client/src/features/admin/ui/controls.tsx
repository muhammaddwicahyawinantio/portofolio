import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  type ButtonHTMLAttributes,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from 'react';
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'framer-motion';
import { CALM, EXPO, IN_OUT } from './motion.js';

export interface PillItem<T extends string> {
  id: T;
  label: string;
  count?: number;
  trail?: ReactNode;
  attrs?: ButtonHTMLAttributes<HTMLButtonElement>;
  current?: boolean;
  sr?: string;
}

export function PillTabs<T extends string>({
  items,
  value,
  onSelect,
  label,
  variant,
}: {
  items: PillItem<T>[];
  value: T | null;
  onSelect: (v: T) => void;
  label: string;
  variant: 'ink' | 'glass';
}) {
  const track = useRef<HTMLDivElement>(null);
  const l = useMotionValue(0);
  const r = useMotionValue(0);
  const t = useMotionValue(0);
  const b = useMotionValue(0);
  const op = useMotionValue(0);
  const clip = useTransform(
    [l, r, t, b],
    ([a, c, d, e]) => `inset(${d}px ${c}px ${e}px ${a}px round 999px)`
  );
  const prev = useRef<[number, number] | null>(null);
  const reduce = useReducedMotion();

  const place = useCallback(
    (animated: boolean) => {
      const box = track.current;
      if (!box) return;
      const el = value ? box.querySelector<HTMLElement>(`[data-tab="${value}"]`) : null;
      if (!el || !el.offsetWidth) {
        animate(op, 0, { duration: 0.2 });
        prev.current = null;
        return;
      }
      const W = box.scrollWidth;
      const H = box.offsetHeight;
      const L0 = el.offsetLeft;
      const R0 = W - (el.offsetLeft + el.offsetWidth);
      t.set(el.offsetTop);
      b.set(H - (el.offsetTop + el.offsetHeight));
      const p = prev.current;
      prev.current = [L0, R0];
      if (!animated || reduce || !p) {
        l.set(L0);
        r.set(R0);
        animate(op, 1, { duration: p || !animated ? 0 : 0.25 });
        return;
      }
      animate(op, 1, { duration: 0.2 });
      const right = L0 > p[0];
      animate(l, L0, { duration: right ? 0.52 : 0.34, ease: right ? IN_OUT : CALM });
      animate(r, R0, { duration: right ? 0.34 : 0.52, ease: right ? CALM : IN_OUT });
    },
    [value, reduce, l, r, t, b, op]
  );

  useLayoutEffect(() => {
    place(true);
  }, [place]);

  useEffect(() => {
    const box = track.current;
    if (!box || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(() => place(false));
    ro.observe(box);
    return () => ro.disconnect();
  }, [place]);

  const renderRow = (copy: boolean) =>
    items.map((it) => {
      const on = it.id === value;
      const inner = (
        <>
          <span>{it.label}</span>
          {it.count ? <span className="adm-count">{it.count}</span> : null}
          {it.trail}
          {!copy && it.sr ? <span className="sr-only">{it.sr}</span> : null}
        </>
      );
      if (copy) {
        return (
          <span key={it.id} className="adm-pill">
            {inner}
          </span>
        );
      }
      return (
        <button
          key={it.id}
          type="button"
          data-tab={it.id}
          aria-current={(it.current ?? on) ? 'page' : undefined}
          {...it.attrs}
          onClick={() => onSelect(it.id)}
          className="adm-pill relative z-[1]"
        >
          {inner}
        </button>
      );
    });

  return (
    <nav
      aria-label={label}
      className={`adm-pills ${variant === 'ink' ? 'adm-pills-ink' : 'adm-pills-glass'}`}
    >
      <div ref={track} className="relative flex w-max gap-0.5 p-1">
        {renderRow(false)}
        <motion.span
          aria-hidden="true"
          className="adm-pill-overlay"
          style={{ clipPath: clip, opacity: op }}
        >
          {renderRow(true)}
        </motion.span>
      </div>
    </nav>
  );
}

export function Segmented<T extends string>({
  items,
  value,
  onChange,
  label,
  tabs = false,
  counts,
}: {
  items: { id: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  label: string;
  tabs?: boolean;
  counts?: Partial<Record<T, number>>;
}) {
  const i = Math.max(
    0,
    items.findIndex((x) => x.id === value)
  );
  const onKey = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const n = (i + (e.key === 'ArrowRight' ? 1 : items.length - 1)) % items.length;
    const next = items[n];
    if (!next) return;
    onChange(next.id);
    const btn = e.currentTarget.querySelectorAll('button')[n];
    btn?.focus();
  };

  return (
    <div
      role={tabs ? 'tablist' : 'group'}
      aria-label={label}
      onKeyDown={onKey}
      className="adm-well relative inline-grid auto-cols-fr grid-flow-col rounded-full p-[3px]"
    >
      <span
        className="pointer-events-none absolute inset-y-[3px] left-[3px]"
        style={{ width: `calc((100% - 6px) / ${items.length})` }}
        aria-hidden="true"
      >
        <motion.span
          className="adm-seg-thumb"
          initial={false}
          animate={{ x: `${i * 100}%` }}
          transition={{ duration: 0.45, ease: EXPO }}
        />
      </span>
      {items.map((it) => {
        const on = it.id === value;
        const n = counts?.[it.id];
        return (
          <button
            key={it.id}
            type="button"
            role={tabs ? 'tab' : undefined}
            aria-selected={tabs ? on : undefined}
            aria-pressed={tabs ? undefined : on}
            tabIndex={tabs && !on ? -1 : 0}
            onClick={() => onChange(it.id)}
            className="adm-seg-btn"
          >
            <span>{it.label}</span>
            {n !== undefined && <span className="adm-count">{n}</span>}
          </button>
        );
      })}
    </div>
  );
}

export function Field({
  label,
  children,
  hint,
  err,
  wide = false,
}: {
  label: string;
  children: ReactNode;
  hint?: string;
  err?: string | null;
  wide?: boolean;
}) {
  return (
    <label className={`grid min-w-0 gap-1.5 ${wide ? 'sm:col-span-2' : ''}`}>
      <span className="adm-muted text-[12.5px] font-semibold">{label}</span>
      {children}
      {err ? (
        <span className="text-[12px] font-semibold text-[var(--adm-bad)]">{err}</span>
      ) : hint ? (
        <span className="adm-faint text-[12px]">{hint}</span>
      ) : null}
    </label>
  );
}

export function SetCard({
  i = 0,
  title,
  sub,
  children,
  action,
  footer,
}: {
  i?: number;
  title: string;
  sub?: string;
  children: ReactNode;
  action?: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <motion.section
      aria-label={title}
      className="adm-pane grid gap-[18px] p-4 sm:px-[22px] sm:py-5"
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, ease: CALM, delay: 0.03 + i * 0.05 }}
    >
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-[17px] font-semibold tracking-[-0.01em]">{title}</h2>
          {sub && <p className="adm-faint mt-0.5 text-[13px]">{sub}</p>}
        </div>
        {action}
      </header>
      {children}
      {footer && (
        <div className="border-t border-[var(--adm-line)] pt-4 flex flex-wrap items-center justify-end gap-2">
          {footer}
        </div>
      )}
    </motion.section>
  );
}

export function Row({
  title,
  desc,
  children,
  id,
}: {
  title: string;
  desc?: string;
  children: ReactNode;
  id?: string;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
      <span className="grid min-w-0 flex-1 basis-[220px] gap-px">
        <b id={id} className="font-semibold">
          {title}
        </b>
        {desc && <small className="adm-faint text-[12.5px]">{desc}</small>}
      </span>
      {children}
    </div>
  );
}
