'use client';

import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import clsx from 'clsx';
import { ArrowUpRight } from 'lucide-react';
import { gsap, useGSAP } from '../../lib/gsap.js';
import { useReducedMotion } from '../../lib/reducedMotion.js';
import { EASINGS } from '../../constants/motion.js';

export interface CreativeMegaMenuItem {
  num: string;
  title: string;
  path: string;
  subtitle: string;
  tech: string;
  image: string;
  imageAlt: string;
}

export interface CreativeMegaMenuProps {
  items: CreativeMegaMenuItem[];
  onSelect: () => void;
  darkSurface?: boolean;
}

export function CreativeMegaMenu({
  items,
  onSelect,
  darkSurface = false,
}: CreativeMegaMenuProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const reducedMotion = useReducedMotion();

  useGSAP(
    () => {
      const panel = panelRef.current;
      if (!panel || reducedMotion) return undefined;

      gsap.fromTo(
        panel,
        { opacity: 0, y: -10, scale: 0.985 },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.26,
          ease: EASINGS.heavyOut,
          clearProps: 'transform',
        }
      );

      return undefined;
    },
    { scope: panelRef, dependencies: [reducedMotion] }
  );

  const activeItem = items[activeIndex] ?? items[0];
  if (!activeItem) return null;

  return (
    <div
      id="creative-menu"
      ref={panelRef}
      role="menu"
      aria-label="Creative Lab Mega Menu"
      className={clsx(
        'absolute right-0 mt-4 w-[580px] lg:w-[640px] rounded border p-3 z-50 grid grid-cols-12 gap-3',
        darkSurface
          ? 'bg-ink border-dark-outline text-bg'
          : 'bg-bg border-line text-ink'
      )}
    >
      {/* Left Column: Creative Routes List */}
      <div className="col-span-5 flex flex-col justify-between gap-2">
        <div
          className={clsx(
            'px-2.5 pt-1.5 pb-2 border-b type-mono-sm text-[10px] uppercase tracking-[0.18em]',
            darkSurface
              ? 'border-dark-outline text-gray-400'
              : 'border-line text-gray-700'
          )}
        >
          Creative Lab · 01 — 02
        </div>

        <div className="flex flex-col gap-1.5 my-auto">
          {items.map((item, idx) => {
            const isActive = idx === activeIndex;
            return (
              <Link
                key={item.path}
                to={item.path}
                role="menuitem"
                onMouseEnter={() => setActiveIndex(idx)}
                onFocus={() => setActiveIndex(idx)}
                onClick={onSelect}
                className={clsx(
                  'group flex items-start justify-between gap-3 px-3 py-3 rounded-sm transition-colors duration-150 ease-[var(--ease-ui)] focus-visible:outline-2 focus-visible:outline-offset-2',
                  isActive
                    ? darkSurface
                      ? 'bg-bg text-ink'
                      : 'bg-ink text-bg'
                    : darkSurface
                      ? 'text-bg hover:bg-ink-soft'
                      : 'text-ink hover:bg-surface'
                )}
              >
                <div className="flex flex-col gap-1 min-w-0">
                  <div className="flex items-baseline gap-2">
                    <span
                      className={clsx(
                        'type-mono-sm text-[10px]',
                        isActive
                          ? darkSurface
                            ? 'text-ink/70'
                            : 'text-bg/70'
                          : 'text-gray-500'
                      )}
                    >
                      {item.num}
                    </span>
                    <span className="font-display text-base font-semibold tracking-tight">
                      {item.title}
                    </span>
                  </div>
                  <span
                    className={clsx(
                      'type-mono-sm text-[10px] uppercase leading-snug',
                      isActive
                        ? darkSurface
                          ? 'text-ink/75'
                          : 'text-bg/80'
                        : darkSurface
                          ? 'text-gray-400'
                          : 'text-gray-700'
                    )}
                  >
                    {item.subtitle}
                  </span>
                </div>

                <ArrowUpRight
                  aria-hidden="true"
                  className={clsx(
                    'w-4 h-4 shrink-0 mt-0.5 transition-transform duration-200',
                    isActive ? 'translate-x-0.5 -translate-y-0.5' : ''
                  )}
                />
              </Link>
            );
          })}
        </div>

        <div
          className={clsx(
            'px-2.5 pt-2 border-t type-mono-sm text-[10px] uppercase tracking-wider flex items-center justify-between',
            darkSurface
              ? 'border-dark-outline text-gray-400'
              : 'border-line text-gray-700'
          )}
        >
          <span>{activeItem.path}</span>
          <span>ESC TO CLOSE</span>
        </div>
      </div>

      {/* Right Column: Animated Image Preview */}
      <Link
        to={activeItem.path}
        onClick={onSelect}
        tabIndex={-1}
        aria-hidden="true"
        className={clsx(
          'group col-span-7 relative aspect-[16/10] rounded-sm overflow-hidden border',
          darkSurface ? 'border-dark-outline bg-ink-soft' : 'border-line bg-ink'
        )}
      >
        {items.map((item, idx) => {
          const shown = idx === activeIndex;
          return (
            <img
              key={item.path}
              src={item.image}
              alt={item.imageAlt}
              className={clsx(
                'absolute inset-0 w-full h-full object-cover transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]',
                shown ? 'opacity-100 scale-100' : 'opacity-0 scale-105 pointer-events-none'
              )}
            />
          );
        })}

        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(180deg, rgba(10,10,10,0.06) 0%, rgba(10,10,10,0.2) 55%, rgba(10,10,10,0.82) 100%)',
          }}
        />

        <div className="relative z-10 h-full p-3.5 flex flex-col justify-end">
          <span className="type-mono-sm text-[10px] uppercase tracking-[0.16em] text-bg/80">
            {activeItem.tech}
          </span>
        </div>
      </Link>
    </div>
  );
}
