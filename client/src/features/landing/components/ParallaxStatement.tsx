import { useEffect, useRef } from 'react';
import { gsap, MOTION } from '../../../lib/motion.js';
import { useReducedMotion } from '../../../lib/reducedMotion.js';

import type { MediaRef, ProjectItem } from '../../../types/domain.ts';

const FRAME_CONFIG = [
  { id: '01', label: '(01) Web App', aspect: 'aspect-[4/3]', speed: -18 },
  { id: '03', label: '(03) 3D', aspect: 'aspect-[3/4]', speed: -28 },
  { id: '04', label: '(04) Dashboard', aspect: 'aspect-[4/3]', speed: -14 },
  { id: '02', label: '(02) Landing', aspect: 'aspect-[4/3]', speed: -24 },
];

function MonochromeFrame({ cover, label, aspect }: { cover?: MediaRef | null; label: string; aspect: string }) {
  return (
    <div
      className={`bg-surface border border-line rounded overflow-hidden ${aspect} relative flex items-center justify-center`}
    >
      {cover?.url ? (
        <img
          src={cover.url}
          alt={cover.alt || label}
          loading="lazy"
          className="w-full h-full object-cover grayscale"
        />
      ) : (
        <div aria-hidden="true" className="w-full h-full bg-bg p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between border-b border-line pb-2">
            <span className="type-mono-sm text-gray-500">{label}</span>
            <span className="w-2 h-2 rounded-full bg-ink" />
          </div>
          <div className="flex flex-col gap-2">
            <div className="h-3 w-3/4 bg-ink" />
            <div className="h-2 w-1/2 bg-gray-300" />
          </div>
        </div>
      )}
    </div>
  );
}

export function ParallaxStatement({ projects = [] }: { projects?: ProjectItem[] }) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || reducedMotion) return undefined;

    const ctx = gsap.context(() => {
      gsap.from('.statement-line', {
        yPercent: 40,
        opacity: 0,
        duration: MOTION.durationBase,
        stagger: 0.12,
        ease: MOTION.ease,
        scrollTrigger: {
          trigger: section,
          start: 'top 78%',
          once: true,
        },
      });

      gsap.utils.toArray<HTMLElement>('.parallax-frame').forEach((frame) => {
        const speed = Number(frame.getAttribute('data-speed') || -16);
        gsap.to(frame, {
          yPercent: speed,
          ease: 'none',
          scrollTrigger: {
            trigger: section,
            start: 'top bottom',
            end: 'bottom top',
            scrub: true,
          },
        });
      });
    }, sectionRef);

    return () => ctx.revert();
  }, [reducedMotion]);

  const covers = projects.map((p) => p.cover).filter(Boolean);

  return (
    <section
      id="statement"
      ref={sectionRef}
      aria-label="Philosophy and Craft"
      className="bg-bg text-ink px-page-margin-mobile lg:px-page-margin py-gutter-xl lg:py-section border-b border-line overflow-hidden"
    >
      <div className="flex items-center justify-between pb-gutter-lg border-b border-line">
        <span className="type-mono-sm uppercase text-gray-700">01 / PHILOSOPHY &amp; CRAFT</span>
        <span className="type-mono-sm uppercase text-gray-700">(2026)</span>
      </div>

      {/* Top Row: Statement + (01) Web App */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-md pt-gutter-xl items-start">
        <div className="lg:col-span-7 flex flex-col gap-gutter-lg">
          <h2 className="type-statement-lg text-ink text-balance">
            <span className="statement-line block">Design that thinks.</span>
            <span className="statement-line block">
              Code that <span className="text-stroke-dark">performs.</span>
            </span>
          </h2>
        </div>

        <figure
          data-speed={FRAME_CONFIG[0].speed}
          className="parallax-frame lg:col-span-3 lg:col-start-10 flex flex-col gap-2 will-change-transform"
        >
          <MonochromeFrame
            cover={covers[0]}
            label={FRAME_CONFIG[0].label}
            aspect={FRAME_CONFIG[0].aspect}
          />
          <figcaption className="type-mono-sm uppercase text-gray-700">
            {FRAME_CONFIG[0].label}
          </figcaption>
        </figure>
      </div>

      {/* Lower Staggered Parallax Row */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-gutter-md pt-gutter-xl items-start">
        <figure
          data-speed={FRAME_CONFIG[1].speed}
          className="parallax-frame md:col-span-3 md:mt-16 flex flex-col gap-2 will-change-transform"
        >
          <MonochromeFrame
            cover={covers[1]}
            label={FRAME_CONFIG[1].label}
            aspect={FRAME_CONFIG[1].aspect}
          />
          <figcaption className="type-mono-sm uppercase text-gray-700">
            {FRAME_CONFIG[1].label}
          </figcaption>
        </figure>

        <figure
          data-speed={FRAME_CONFIG[2].speed}
          className="parallax-frame md:col-span-4 md:col-start-5 flex flex-col gap-2 will-change-transform"
        >
          <MonochromeFrame
            cover={covers[2]}
            label={FRAME_CONFIG[2].label}
            aspect={FRAME_CONFIG[2].aspect}
          />
          <figcaption className="type-mono-sm uppercase text-gray-700">
            {FRAME_CONFIG[2].label}
          </figcaption>
        </figure>

        <figure
          data-speed={FRAME_CONFIG[3].speed}
          className="parallax-frame md:col-span-3 md:col-start-10 md:mt-8 flex flex-col gap-2 will-change-transform"
        >
          <MonochromeFrame
            cover={covers[3]}
            label={FRAME_CONFIG[3].label}
            aspect={FRAME_CONFIG[3].aspect}
          />
          <figcaption className="type-mono-sm uppercase text-gray-700">
            {FRAME_CONFIG[3].label}
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
