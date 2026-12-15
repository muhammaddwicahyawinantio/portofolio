'use client';

import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { useReducedMotion } from '../../lib/reducedMotion.js';

export interface CoverFlowItem {
  id?: string;
  title: string;
  img: string;
  href: string;
}

export interface CoverFlowCarouselProps {
  items: CoverFlowItem[];
  activeIndex?: number;
  autoplay?: boolean;
  autoplayDelay?: number;
  showArrows?: boolean;
  theme?: 'dark' | 'light';
  className?: string;
  onActiveIndexChange?: (index: number) => void;
}

function getCardTransform(offset: number, total: number) {
  if (offset === 0) {
    return {
      isCenter: true,
      transform: 'translateX(0%) scale(1) rotateY(0deg)',
      opacity: 1,
      zIndex: 30,
      brightness: 'brightness(1)',
    };
  }
  if (offset === 1) {
    return {
      isCenter: false,
      transform: 'translateX(54%) scale(0.82) rotateY(-24deg)',
      opacity: 0.62,
      zIndex: 20,
      brightness: 'brightness(0.68)',
    };
  }
  if (offset === 2 && total > 3) {
    return {
      isCenter: false,
      transform: 'translateX(94%) scale(0.66) rotateY(-36deg)',
      opacity: 0.32,
      zIndex: 10,
      brightness: 'brightness(0.45)',
    };
  }
  if (offset === total - 1) {
    return {
      isCenter: false,
      transform: 'translateX(-54%) scale(0.82) rotateY(24deg)',
      opacity: 0.62,
      zIndex: 20,
      brightness: 'brightness(0.68)',
    };
  }
  if (offset === total - 2 && total > 3) {
    return {
      isCenter: false,
      transform: 'translateX(-94%) scale(0.66) rotateY(36deg)',
      opacity: 0.32,
      zIndex: 10,
      brightness: 'brightness(0.45)',
    };
  }
  return {
    isCenter: false,
    transform: 'translateX(0%) scale(0.45) rotateY(0deg)',
    opacity: 0,
    zIndex: 0,
    brightness: 'brightness(0.35)',
  };
}

export function CoverFlowCarousel({
  items,
  activeIndex: controlledIndex,
  autoplay = true,
  autoplayDelay = 4500,
  showArrows = true,
  theme = 'dark',
  className = '',
  onActiveIndexChange,
}: CoverFlowCarouselProps) {
  const [internalIndex, setInternalIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const reducedMotion = useReducedMotion();
  const total = items.length;
  const isControlled = controlledIndex !== undefined;
  const currentIndex = isControlled ? controlledIndex : internalIndex;
  const safeIndex = total > 0 ? ((currentIndex % total) + total) % total : 0;

  useEffect(() => {
    if (!isControlled) {
      onActiveIndexChange?.(safeIndex);
    }
  }, [isControlled, safeIndex, onActiveIndexChange]);

  const setSlide = useCallback(
    (next: number) => {
      if (total <= 0) return;
      const normalized = ((next % total) + total) % total;
      if (!isControlled) setInternalIndex(normalized);
      onActiveIndexChange?.(normalized);
    },
    [isControlled, onActiveIndexChange, total]
  );

  const nextSlide = useCallback(() => {
    if (total <= 1) return;
    setSlide(safeIndex + 1);
  }, [safeIndex, setSlide, total]);

  const prevSlide = useCallback(() => {
    if (total <= 1) return;
    setSlide(safeIndex - 1);
  }, [safeIndex, setSlide, total]);

  const goToSlide = (idx: number) => {
    setSlide(idx);
  };

  useEffect(() => {
    if (!autoplay || reducedMotion || isHovered || total <= 1) return undefined;
    const interval = setInterval(nextSlide, autoplayDelay);
    return () => clearInterval(interval);
  }, [autoplay, autoplayDelay, isHovered, nextSlide, reducedMotion, total]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') prevSlide();
      if (e.key === 'ArrowRight') nextSlide();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [nextSlide, prevSlide]);

  if (!items || total === 0) return null;

  return (
    <div
      className={`relative w-full flex flex-col items-center justify-center overflow-hidden py-4 select-none ${className}`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* 3D Coverflow Stage (Large Responsive Landscape Cards) */}
      <div
        className="relative w-full flex items-center justify-center"
        style={{ perspective: '1400px' }}
      >
        {/* Sizing spacer keeps container height proportional to the landscape card */}
        <div
          aria-hidden="true"
          className="w-[80vw] sm:w-[64vw] md:w-[500px] lg:w-[600px] xl:w-[660px] aspect-[16/10] pointer-events-none opacity-0"
        />

        {items.map((item, idx) => {
          const offset = (idx - safeIndex + total) % total;
          const { isCenter, transform, opacity, zIndex, brightness } = getCardTransform(
            offset,
            total
          );

          return (
            <div
              key={item.id || `${item.href}-${idx}`}
              onClick={() => {
                if (!isCenter) goToSlide(idx);
              }}
              style={{
                transform,
                opacity,
                zIndex,
                filter: brightness,
                transformOrigin: 'center center',
                transition: reducedMotion
                  ? 'opacity 150ms ease'
                  : 'transform 750ms cubic-bezier(0.25, 1, 0.5, 1), opacity 600ms ease, filter 600ms ease',
              }}
              className={`absolute w-[80vw] sm:w-[64vw] md:w-[500px] lg:w-[600px] xl:w-[660px] aspect-[16/10] rounded-lg overflow-hidden border cursor-pointer ${
                theme === 'light'
                  ? `bg-gray-100 ${isCenter ? 'border-ink/25' : 'border-line'}`
                  : `bg-ink-soft ${isCenter ? 'border-bg/35' : 'border-dark-outline'}`
              }`}
            >
              {/* Landscape Cover Image */}
              <img
                src={item.img}
                alt={item.title}
                loading={isCenter ? 'eager' : 'lazy'}
                className="absolute inset-0 w-full h-full object-cover"
              />

              {/* Monochrome Bottom Legibility Scrim */}
              <div
                aria-hidden="true"
                className="absolute inset-0 pointer-events-none z-10"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(10,10,10,0.08) 0%, rgba(10,10,10,0.18) 45%, rgba(10,10,10,0.88) 100%)',
                }}
              />

              {/* Center Card Clickable Link Overlay (/works/:slug) */}
              {isCenter ? (
                <Link
                  to={item.href}
                  className="group relative z-20 w-full h-full p-5 sm:p-8 flex items-end justify-between gap-4 focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-bg"
                >
                  <h3 className="font-display text-xl sm:text-3xl lg:text-4xl font-bold uppercase tracking-tight text-bg leading-none">
                    {item.title}
                  </h3>
                  <span
                    aria-hidden="true"
                    className="shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-bg text-ink type-mono-sm uppercase font-medium transition-transform duration-200 group-hover:scale-105"
                  >
                    <span>View Work</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </span>
                </Link>
              ) : (
                <div
                  aria-hidden="true"
                  className="relative z-20 w-full h-full p-5 sm:p-8 flex items-end justify-between gap-4 opacity-0 pointer-events-none"
                >
                  <span className="font-display text-xl sm:text-3xl font-bold uppercase text-bg">
                    {item.title}
                  </span>
                </div>
              )}
            </div>
          );
        })}

        {/* Left / Right Navigation Arrows */}
        {showArrows && total > 1 && (
          <>
            <button
              type="button"
              onClick={prevSlide}
              aria-label="Previous project"
              className="absolute left-2 sm:left-6 top-1/2 -translate-y-1/2 z-40 w-11 h-11 rounded-full bg-ink/85 border border-dark-outline text-bg flex items-center justify-center hover:bg-bg hover:text-ink transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bg"
            >
              <ChevronLeft className="w-5 h-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={nextSlide}
              aria-label="Next project"
              className="absolute right-2 sm:right-6 top-1/2 -translate-y-1/2 z-40 w-11 h-11 rounded-full bg-ink/85 border border-dark-outline text-bg flex items-center justify-center hover:bg-bg hover:text-ink transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bg"
            >
              <ChevronRight className="w-5 h-5" aria-hidden="true" />
            </button>
          </>
        )}
      </div>

      {/* Monochrome Pagination Dots */}
      {total > 1 && (
        <div
          className="mt-4 flex items-center justify-center gap-2 z-30"
          role="tablist"
          aria-label="Project slides"
        >
          {items.map((item, idx) => {
            const active = idx === safeIndex;
            return (
              <button
                key={item.id || `${item.href}-dot-${idx}`}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => goToSlide(idx)}
                aria-label={`Go to ${item.title}`}
                className={`h-2 rounded-full border-0 cursor-pointer transition-all duration-300 ${
                  active
                    ? `w-7 ${theme === 'light' ? 'bg-ink' : 'bg-bg'}`
                    : `w-2 ${
                        theme === 'light'
                          ? 'bg-gray-300 hover:bg-gray-500'
                          : 'bg-gray-500/50 hover:bg-gray-400'
                      }`
                }`}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}

export const Component = CoverFlowCarousel;
export default CoverFlowCarousel;
