import * as React from 'react';
import { AnimatePresence, motion, useInView, useReducedMotion } from 'framer-motion';
import { cn } from '../../lib/utils.js';

export interface ToolMeshTool {
  name: string;
  /** URL of a single-colour SVG logo (used as a mask) */
  logo: string;
}

export interface ToolMeshCategory {
  /** What the tile represents: stays put while its tools swap */
  job: string;
  tools: ToolMeshTool[];
}

export interface ToolMeshProps extends React.HTMLAttributes<HTMLDivElement> {
  /** 7 categories: 2 on top, 3 in middle (index 3 is featured centre), 2 below */
  categories: ToolMeshCategory[];
  /** Border accent of the centre/active tile (monochrome default #0A0A0A) */
  accent?: string;
  /** ms between two swaps */
  interval?: number;
}

const TILE = 80;
const FADE_S = 0.3;
const AT: [number, number][] = [
  [0.5, 0],
  [1.5, 0],
  [0, 1],
  [1, 1],
  [2, 1],
  [0.5, 2],
  [1.5, 2],
];
const CENTRE = 3;
const RING = [0, 1, 2, 4, 5, 6];
const MIN_HOP = 1.5;

const gap = (a: number, b: number) =>
  Math.hypot(AT[a]![0] - AT[b]![0], AT[a]![1] - AT[b]![1]);

function hop(left: number[], from: number | null): number {
  if (from === null) return left[Math.floor(Math.random() * left.length)]!;
  let pool = left.filter((c) => gap(c, from) >= MIN_HOP);
  if (!pool.length) {
    const best = Math.max(...left.map((c) => gap(c, from)));
    pool = left.filter((c) => gap(c, from) === best);
  }
  return pool[Math.floor(Math.random() * pool.length)]!;
}

function planLoop(after: number | null): number[] {
  const left = [...RING];
  const order: number[] = [];
  let from = after;
  while (left.length) {
    const pick = hop(left, from);
    order.push(pick);
    left.splice(left.indexOf(pick), 1);
    from = pick;
  }
  return [CENTRE, order[0]!, order[1]!, order[2]!, CENTRE, order[3]!, order[4]!, order[5]!];
}

function Tile({
  category,
  step,
  featured,
  accent,
  active,
  onHoverStart,
  onHoverEnd,
  onTogglePin,
}: {
  category: ToolMeshCategory;
  step: number;
  featured: boolean;
  accent: string;
  active: boolean;
  onHoverStart: () => void;
  onHoverEnd: () => void;
  onTogglePin: () => void;
}) {
  const tool = category.tools[step % category.tools.length] ?? { name: category.job, logo: '' };

  return (
    <div className="relative">
      <button
        type="button"
        onMouseEnter={onHoverStart}
        onMouseLeave={onHoverEnd}
        onFocus={onHoverStart}
        onBlur={onHoverEnd}
        onClick={onTogglePin}
        aria-label={`${category.job}: ${tool.name}`}
        aria-pressed={active}
        className="relative flex rounded-xl bg-white cursor-pointer transition-transform duration-200 hover:scale-[1.06] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        style={{
          width: TILE,
          height: TILE,
        }}
      >
        <div
          className="absolute inset-0 rounded-xl border transition-colors duration-200"
          style={{
            borderColor: active
              ? accent
              : featured
                ? `color-mix(in srgb, ${accent} 45%, transparent)`
                : 'rgba(10, 10, 10, 0.14)',
          }}
        />
        <AnimatePresence mode="wait" initial={false}>
          {tool.logo ? (
            <motion.img
              key={tool.name}
              src={tool.logo}
              alt=""
              aria-hidden="true"
              loading="lazy"
              initial={{ opacity: 0, scale: 0.86 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.86 }}
              transition={{ duration: FADE_S, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-20 m-auto size-9 object-contain"
            />
          ) : (
            <motion.span
              key={tool.name}
              aria-hidden="true"
              initial={{ opacity: 0, scale: 0.86 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.86 }}
              transition={{ duration: FADE_S, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-20 m-auto size-9 flex items-center justify-center"
            >
              <span className="type-mono-sm text-[11px] font-bold uppercase text-ink">
                {tool.name.slice(0, 2)}
              </span>
            </motion.span>
          )}
        </AnimatePresence>
      </button>

      {/* Animated hover / click text tooltip */}
      <AnimatePresence>
        {active && (
          <motion.div
            role="status"
            initial={{ opacity: 0, y: 6, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.95 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-none absolute -top-11 left-1/2 -translate-x-1/2 z-40 whitespace-nowrap rounded-full bg-ink text-bg border border-dark-outline px-3 py-1 flex items-center gap-1.5 shadow-sm"
          >
            <span className="text-xs font-semibold">{tool.name}</span>
            <span className="type-mono-sm text-[10px] text-gray-300 uppercase">
              · {category.job}
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function ToolMesh({
  categories,
  accent = '#0A0A0A',
  interval = 1600,
  className,
  ...props
}: ToolMeshProps) {
  const ref = React.useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const inView = useInView(ref, { amount: 0.3 });
  const [steps, setSteps] = React.useState<number[]>(() => categories.map(() => 0));
  const [hoveredIdx, setHoveredIdx] = React.useState<number | null>(null);
  const [pinnedIdx, setPinnedIdx] = React.useState<number | null>(null);
  const queue = React.useRef<number[]>([]);
  const lastRing = React.useRef<number | null>(null);

  React.useEffect(() => {
    if (reduce || !inView) return undefined;
    const id = window.setInterval(() => {
      if (!queue.current.length) queue.current = planLoop(lastRing.current);
      const next = queue.current.shift()!;
      if (next !== CENTRE) lastRing.current = next;
      setSteps((s) => s.map((v, i) => (i === next ? v + 1 : v)));
    }, interval);
    return () => window.clearInterval(id);
  }, [reduce, inView, interval]);

  // Dismiss pinned tooltip when clicking outside
  React.useEffect(() => {
    if (pinnedIdx === null) return undefined;
    const onDocDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setPinnedIdx(null);
      }
    };
    document.addEventListener('pointerdown', onDocDown);
    return () => document.removeEventListener('pointerdown', onDocDown);
  }, [pinnedIdx]);

  const rows = [categories.slice(0, 2), categories.slice(2, 5), categories.slice(5, 7)];
  let index = 0;

  return (
    <div ref={ref} className={cn('relative mx-auto w-fit py-4', className)} {...props}>
      {rows.map((row, r) => (
        <div
          key={r}
          className={cn('flex w-fit justify-center gap-2', r === 1 ? 'my-2' : 'mx-auto')}
        >
          {row.map((category) => {
            const i = index++;
            const isActive = pinnedIdx === i || hoveredIdx === i;
            return (
              <Tile
                key={category.job}
                category={category}
                step={steps[i] ?? 0}
                featured={i === CENTRE}
                accent={accent}
                active={isActive}
                onHoverStart={() => setHoveredIdx(i)}
                onHoverEnd={() => setHoveredIdx((prev) => (prev === i ? null : prev))}
                onTogglePin={() => setPinnedIdx((prev) => (prev === i ? null : i))}
              />
            );
          })}
        </div>
      ))}
    </div>
  );
}

export default ToolMesh;
