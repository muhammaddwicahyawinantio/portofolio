import { useEffect, type ReactNode } from 'react';
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'framer-motion';
import { ArrowUp, RotateCcw } from 'lucide-react';
import { EXPO } from './motion.js';

export function Pane({
  children,
  className = '',
  as = 'div',
  ariaLabel,
}: {
  children: ReactNode;
  className?: string;
  as?: 'div' | 'section';
  ariaLabel?: string;
}) {
  const Comp = as;
  return (
    <Comp aria-label={ariaLabel} className={`adm-pane ${className}`}>
      {children}
    </Comp>
  );
}

export function Tile({
  tone = 1,
  children,
  className = '',
  ariaLabel,
}: {
  tone?: 1 | 2 | 3 | 4;
  children: ReactNode;
  className?: string;
  ariaLabel?: string;
}) {
  return (
    <div aria-label={ariaLabel} className={`adm-tile adm-tone-${tone} ${className}`}>
      {children}
    </div>
  );
}

export function Land({
  i = 0,
  className = '',
  children,
  as = 'section',
  label,
}: {
  i?: number;
  className?: string;
  children: ReactNode;
  as?: 'section' | 'div';
  label?: string;
}) {
  const Comp = as === 'section' ? motion.section : motion.div;
  return (
    <Comp
      aria-label={label}
      className={className}
      initial={{ opacity: 0, y: 20, scale: 0.99 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.65, ease: EXPO, delay: 0.04 + i * 0.06 }}
    >
      {children}
    </Comp>
  );
}

export function RiseTitle({ text, className = '' }: { text: string; className?: string }) {
  const words = text.split(' ');
  let n = 0;
  return (
    <h1
      aria-label={text}
      className={`adm-display text-[28px] font-semibold leading-[1.06] tracking-[-0.025em] lg:text-[clamp(28px,2.4vw,36px)] ${className}`}
    >
      {words.map((word, wi) => (
        <span key={`${text}-${wi}`} aria-hidden="true">
          <span className="inline-block overflow-hidden pb-[0.08em] align-top -mb-[0.08em]">
            {[...word].map((ch, ci) => {
              const delay = n++ * 0.018;
              return (
                <motion.span
                  key={ci}
                  className="inline-block"
                  initial={{ y: '110%' }}
                  animate={{ y: 0 }}
                  transition={{ duration: 0.7, ease: EXPO, delay }}
                >
                  {ch}
                </motion.span>
              );
            })}
          </span>
          {wi < words.length - 1 ? ' ' : null}
        </span>
      ))}
    </h1>
  );
}

export function Count({
  value,
  format = (n) => Math.round(n).toLocaleString('en-US'),
  duration = 0.9,
  delay = 0,
  className,
}: {
  value: number;
  format?: (n: number) => string;
  duration?: number;
  delay?: number;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const mv = useMotionValue(0);
  const text = useTransform(mv, (v) => format(v));

  useEffect(() => {
    if (reduce) {
      mv.set(value);
      return undefined;
    }
    const ctrl = animate(mv, value, { duration, delay, ease: [0.33, 1, 0.68, 1] });
    return () => ctrl.stop();
  }, [value, duration, delay, reduce, mv]);

  return <motion.span className={className}>{text}</motion.span>;
}

export function Delta({ value, suffix = '%' }: { value: number; suffix?: string }) {
  const down = value < 0;
  return (
    <span className={`adm-delta ${down ? 'is-down' : ''}`}>
      <ArrowUp size={12} strokeWidth={2.4} aria-hidden="true" />
      <span className="sr-only">{down ? 'down ' : 'up '}</span>
      {Math.abs(value)}
      {suffix}
    </span>
  );
}

export function StatusDot({
  variant,
  label,
}: {
  variant: 'on' | 'off' | 'warn' | 'bad';
  label: string;
}) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-[12.5px] font-medium">
      <span className={`adm-dot adm-dot-${variant}`} aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

export function Bone({ className = '' }: { className?: string }) {
  return <span aria-hidden="true" className={`adm-bone ${className}`} />;
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="adm-muted grid place-items-center gap-2 px-6 py-14 text-center">
      <p className="text-[15px] font-semibold text-[var(--adm-text)]">{title}</p>
      {description && <p className="text-[13px] max-w-md">{description}</p>}
      {action && <div className="pt-2">{action}</div>}
    </div>
  );
}

export function ErrorState({
  title = 'Failed to load data',
  description,
  onRetry,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
}) {
  return (
    <Pane className="p-6 flex flex-col items-start gap-2.5">
      <span className="adm-mono text-[11px] uppercase tracking-wider text-[var(--adm-text)]">
        ERROR
      </span>
      <p className="text-[15px] font-semibold text-[var(--adm-text)]">{title}</p>
      {description && <p className="adm-muted text-[13px]">{description}</p>}
      {onRetry && (
        <button type="button" onClick={onRetry} className="adm-btn adm-btn-sm mt-1">
          <RotateCcw size={14} aria-hidden="true" />
          <span>Retry</span>
        </button>
      )}
    </Pane>
  );
}

function initialsOf(name: string): string {
  return name
    .replace(/&/g, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w.charAt(0).toUpperCase())
    .join('');
}

export function Avatar({ name, size = 36 }: { name: string; size?: number }) {
  const initials = initialsOf(name) || 'DC';
  return (
    <span
      className="adm-av"
      style={{ width: size, height: size, fontSize: size <= 28 ? 11 : 12 }}
      aria-hidden="true"
    >
      {initials}
    </span>
  );
}

export function BrandMark({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d="M4.5 3.5h15v4.2h-4.6v4.4h-4.4v4.4H6.6v4h-2.1z" fill="currentColor" />
    </svg>
  );
}
