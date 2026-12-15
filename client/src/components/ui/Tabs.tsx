import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import clsx from 'clsx';
import { useReducedMotion } from '../../lib/reducedMotion.js';

export interface TabOption {
  key: string;
  label: string;
  count?: number;
}

export interface TabsProps {
  tabs: readonly TabOption[];
  activeKey: string;
  onChange: (key: string) => void;
  ariaLabel: string;
  idPrefix: string;
  className?: string;
}

export function Tabs({
  tabs,
  activeKey,
  onChange,
  ariaLabel,
  idPrefix,
  className,
}: TabsProps) {
  const reducedMotion = useReducedMotion();
  const listRef = useRef<HTMLDivElement | null>(null);
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [indicator, setIndicator] = useState<{ left: number; width: number; ready: boolean }>({
    left: 0,
    width: 0,
    ready: false,
  });

  const activeIndex = Math.max(
    0,
    tabs.findIndex((t) => t.key === activeKey)
  );

  const measureIndicator = useCallback(() => {
    const activeBtn = buttonRefs.current[activeIndex];
    if (!activeBtn) return;
    setIndicator({
      left: activeBtn.offsetLeft,
      width: activeBtn.offsetWidth,
      ready: true,
    });
  }, [activeIndex]);

  useLayoutEffect(() => {
    measureIndicator();
  }, [measureIndicator, tabs]);

  useEffect(() => {
    const listEl = listRef.current;
    if (!listEl || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(() => measureIndicator());
    ro.observe(listEl);
    return () => ro.disconnect();
  }, [measureIndicator]);

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (tabs.length === 0) return;
    let nextIndex = -1;
    if (e.key === 'ArrowRight') {
      nextIndex = (activeIndex + 1) % tabs.length;
    } else if (e.key === 'ArrowLeft') {
      nextIndex = (activeIndex - 1 + tabs.length) % tabs.length;
    } else if (e.key === 'Home') {
      nextIndex = 0;
    } else if (e.key === 'End') {
      nextIndex = tabs.length - 1;
    }

    if (nextIndex >= 0) {
      e.preventDefault();
      const target = tabs[nextIndex];
      if (target) {
        onChange(target.key);
        buttonRefs.current[nextIndex]?.focus();
      }
    }
  };

  return (
    <div
      ref={listRef}
      role="tablist"
      aria-label={ariaLabel}
      onKeyDown={handleKeyDown}
      className={clsx(
        'relative inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-full border border-line bg-surface p-1',
        className
      )}
    >
      {indicator.ready && (
        <span
          aria-hidden="true"
          className={clsx(
            'pointer-events-none absolute top-1 bottom-1 left-0 rounded-full bg-ink',
            reducedMotion ? '' : 'transition-[transform,width] duration-200 ease-[var(--ease-ui)]'
          )}
          style={{
            width: `${indicator.width}px`,
            transform: `translateX(${indicator.left}px)`,
          }}
        />
      )}

      {tabs.map((tab, index) => {
        const isSelected = tab.key === activeKey;
        return (
          <button
            key={tab.key}
            ref={(el) => {
              buttonRefs.current[index] = el;
            }}
            id={`${idPrefix}-tab-${tab.key}`}
            role="tab"
            type="button"
            aria-selected={isSelected}
            aria-controls={`${idPrefix}-panel`}
            tabIndex={isSelected ? 0 : -1}
            onClick={() => onChange(tab.key)}
            className={clsx(
              'relative z-10 shrink-0 rounded-full px-4 py-1.5 type-mono-sm uppercase tracking-wider transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink',
              isSelected ? 'text-bg' : 'text-gray-700 hover:text-ink'
            )}
          >
            <span>{tab.label}</span>
            {typeof tab.count === 'number' && (
              <span
                className={clsx(
                  'ml-1.5 tabular-nums',
                  isSelected ? 'text-gray-300' : 'text-gray-700'
                )}
              >
                ({tab.count})
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
