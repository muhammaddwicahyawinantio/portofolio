import { useRef } from 'react';
import { gsap, useGSAP } from '../../../../lib/gsap.js';
import { DURATIONS, EASINGS, LATEST_WORKS_MOTION } from '../../../../constants/motion.js';
import type { ProjectItem } from '../../../../types/domain.ts';

interface WorkNumericCounterProps {
  activeIndex: number;
  total: number;
  reducedMotion: boolean;
}

/**
 * Vertical roll-up numeric counter formatted as `01 / 05` in JetBrains Mono.
 */
export function WorkNumericCounter({
  activeIndex,
  total,
  reducedMotion,
}: WorkNumericCounterProps) {
  const trackRef = useRef<HTMLSpanElement | null>(null);
  const totalFormatted = String(total).padStart(2, '0');

  useGSAP(
    () => {
      const track = trackRef.current;
      if (!track) return;

      const yPercent = -(activeIndex * (100 / Math.max(1, total)));
      if (reducedMotion) {
        gsap.set(track, { yPercent });
        return;
      }

      gsap.to(track, {
        yPercent,
        duration: DURATIONS.counterRoll,
        ease: EASINGS.heavyOut,
        overwrite: 'auto',
      });
    },
    { dependencies: [activeIndex, total, reducedMotion] }
  );

  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      className="inline-flex items-center gap-1.5 type-mono-sm uppercase text-bg tabular-nums"
    >
      <span className="sr-only">
        Project {activeIndex + 1} of {total}
      </span>
      <span
        aria-hidden="true"
        className="relative inline-block h-[1.35em] overflow-hidden align-middle"
      >
        <span ref={trackRef} className="flex flex-col will-change-transform">
          {Array.from({ length: total }, (_, idx) => (
            <span key={idx} className="block h-[1.35em] leading-[1.35em]">
              {String(idx + 1).padStart(2, '0')}
            </span>
          ))}
        </span>
      </span>
      <span aria-hidden="true" className="text-gray-500">
        /
      </span>
      <span aria-hidden="true">{totalFormatted}</span>
    </div>
  );
}

interface ProjectTitleRevealProps {
  project: ProjectItem | undefined;
  activeIndex: number;
  reducedMotion: boolean;
}

/**
 * Progressive left-to-right clip-path masking + horizontal x shift (-24 -> 0)
 * replayed every time the active coverflow project changes.
 */
export function ProjectTitleReveal({
  project,
  activeIndex,
  reducedMotion,
}: ProjectTitleRevealProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const metaRef = useRef<HTMLSpanElement | null>(null);
  const titleRef = useRef<HTMLHeadingElement | null>(null);

  useGSAP(
    () => {
      const meta = metaRef.current;
      const title = titleRef.current;
      if (!meta || !title) return;

      if (reducedMotion) {
        gsap.set([meta, title], {
          clearProps: 'clipPath,transform,opacity',
        });
        return;
      }

      const tl = gsap.timeline({ defaults: { overwrite: 'auto' } });

      tl.fromTo(
        meta,
        {
          clipPath: 'inset(0 100% 0 0)',
          x: -LATEST_WORKS_MOTION.titleShiftXPx * 0.65,
          opacity: 0.4,
        },
        {
          clipPath: 'inset(0 0% 0 0)',
          x: 0,
          opacity: 1,
          duration: DURATIONS.titleMaskSwap * 0.85,
          ease: EASINGS.heavyOut,
        },
        0
      ).fromTo(
        title,
        {
          clipPath: 'inset(0 100% 0 0)',
          x: -LATEST_WORKS_MOTION.titleShiftXPx,
          opacity: 0.35,
        },
        {
          clipPath: 'inset(0 0% 0 0)',
          x: 0,
          opacity: 1,
          duration: DURATIONS.titleMaskSwap,
          ease: EASINGS.reveal,
        },
        0.05
      );
    },
    { scope: containerRef, dependencies: [activeIndex, project?.title, reducedMotion] }
  );

  const categoryLabel = (project?.category || 'selected-work').replace(/-/g, ' ').toUpperCase();
  const yearLabel = project?.year || 2026;

  return (
    <div
      ref={containerRef}
      className="flex flex-col items-center sm:items-start gap-1 text-center sm:text-left overflow-hidden"
    >
      <span ref={metaRef} className="type-mono-sm uppercase text-gray-500 block">
        {categoryLabel} · ({yearLabel})
      </span>
      <h3
        ref={titleRef}
        className="font-display text-2xl sm:text-3xl lg:text-4xl font-semibold tracking-tight text-bg"
      >
        {project?.title || 'Featured Work'}
      </h3>
    </div>
  );
}
