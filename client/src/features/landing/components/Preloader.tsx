import { useEffect, useRef, useState } from 'react';
import { gsap, MOTION } from '../../../lib/motion.js';
import { prefersReducedMotion } from '../../../lib/reducedMotion.js';

const STORAGE_KEY = 'pdwi_preloaded';

export function Preloader() {
  const [visible, setVisible] = useState(() => {
    if (typeof window === 'undefined') return false;
    if (prefersReducedMotion()) return false;
    try {
      return window.sessionStorage.getItem(STORAGE_KEY) !== '1';
    } catch {
      return false;
    }
  });
  const [count, setCount] = useState(0);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!visible) return undefined;

    const progress = { value: 0 };
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        onComplete: () => {
          try {
            window.sessionStorage.setItem(STORAGE_KEY, '1');
          } catch {
            // ignore storage errors
          }
          setVisible(false);
        },
      });

      tl.to(progress, {
        value: 100,
        duration: 0.75,
        ease: 'power2.inOut',
        onUpdate: () => setCount(Math.round(progress.value)),
      }).to(rootRef.current, {
        yPercent: -100,
        duration: 0.45,
        ease: MOTION.ease,
      });
    }, rootRef);

    return () => ctx.revert();
  }, [visible]);

  if (!visible) return null;

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      className="fixed inset-0 z-[70] bg-bg text-ink flex flex-col justify-between px-page-margin-mobile lg:px-page-margin py-gutter-lg"
    >
      <div className="flex items-center justify-between border-b border-line pb-gutter-sm">
        <span className="font-display text-2xl font-semibold tracking-tight">DC</span>
        <span className="type-mono-sm uppercase text-gray-700">LOADING PORTFOLIO</span>
      </div>

      <div className="flex items-end justify-between gap-4">
        <span className="type-mono-sm uppercase text-gray-700">M. DWI CAHYA WINANTIO</span>
        <span className="font-display text-[clamp(4rem,14vw,10rem)] font-bold leading-none tracking-[-0.04em] tabular-nums">
          {String(count).padStart(2, '0')}
        </span>
      </div>

      <div className="w-full h-px bg-line overflow-hidden">
        <div
          className="h-full bg-ink origin-left transition-transform duration-75"
          style={{ transform: `scaleX(${count / 100})` }}
        />
      </div>
    </div>
  );
}
