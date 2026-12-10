import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { gsap } from '../../../lib/motion.js';
import { useReducedMotion } from '../../../lib/reducedMotion.js';

import type { ProjectItem } from '../../../types/domain.ts';

export function HorizontalProjects({ projects = [] }: { projects?: ProjectItem[] }) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const reducedMotion = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState(1);
  const [progress, setProgress] = useState(0);

  const count = projects.length;

  useEffect(() => {
    const section = sectionRef.current;
    const track = trackRef.current;
    if (!section || !track || reducedMotion || count <= 1) return undefined;

    const isDesktop = typeof window !== 'undefined' && window.innerWidth >= 1024;
    if (!isDesktop) return undefined;

    const ctx = gsap.context(() => {
      const getScrollAmount = () => Math.max(0, track.scrollWidth - window.innerWidth + 160);

      gsap.to(track, {
        x: () => -getScrollAmount(),
        ease: 'none',
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: () => `+=${Math.max(600, getScrollAmount())}`,
          pin: true,
          scrub: 0.7,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            setProgress(self.progress);
            const idx = Math.min(count, Math.max(1, Math.round(self.progress * (count - 1)) + 1));
            setActiveIndex(idx);
          },
        },
      });
    }, sectionRef);

    return () => ctx.revert();
  }, [count, reducedMotion]);

  return (
    <section
      ref={sectionRef}
      aria-label="Selected Projects"
      className="dark-surface bg-ink text-bg py-gutter-xl lg:py-gutter-xl overflow-hidden flex flex-col gap-gutter-lg"
    >
      {/* Header */}
      <div className="px-page-margin-mobile lg:px-page-margin flex items-center justify-between pb-gutter-md border-b border-dark-outline">
        <span className="type-mono-sm uppercase text-gray-500">02 / SELECTED WORK</span>
        <div className="flex items-center gap-6">
          <span className="type-mono-sm uppercase text-bg">
            {String(count > 0 ? activeIndex : 0).padStart(2, '0')} / {String(count).padStart(2, '0')}
          </span>
          <Link
            to="/works"
            className="type-mono-sm uppercase text-bg border border-dark-outline rounded-full px-4 py-1.5 hover:bg-bg hover:text-ink transition-colors duration-150"
          >
            All works ↗
          </Link>
        </div>
      </div>

      {/* Track */}
      {count === 0 ? (
        <div className="px-page-margin-mobile lg:px-page-margin py-gutter-xl">
          <div className="border border-dark-outline bg-ink-soft rounded p-gutter-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex flex-col gap-1">
              <span className="type-mono-sm uppercase text-gray-500">PORTFOLIO ARCHIVE</span>
              <h2 className="type-headline-md text-bg">
                Featured projects will appear here once published in Admin.
              </h2>
            </div>
            <Link
              to="/works"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-bg text-ink text-sm font-medium hover:bg-ink hover:text-bg border border-bg transition-colors"
            >
              <span>Browse works</span>
              <span aria-hidden="true">↗</span>
            </Link>
          </div>
        </div>
      ) : (
        <div className="pl-page-margin-mobile lg:pl-page-margin overflow-x-auto lg:overflow-visible snap-x snap-mandatory">
          <div ref={trackRef} className="flex items-stretch gap-gutter-md pr-gutter-lg w-max">
            {projects.map((project, idx) => (
              <article
                key={project._id || project.slug}
                className="snap-start w-[82vw] sm:w-[420px] lg:w-[460px] shrink-0 bg-ink-soft border border-dark-outline rounded overflow-hidden flex flex-col group"
              >
                <Link to={`/works/${project.slug}`} className="flex flex-col h-full">
                  <div className="relative w-full aspect-[4/5] max-h-[520px] border-b border-dark-outline overflow-hidden bg-ink">
                    {project.cover?.url ? (
                      <img
                        src={project.cover.url}
                        alt={project.title}
                        loading="lazy"
                        className="w-full h-full object-cover transition-transform duration-300 ease-[var(--ease-ui)] group-hover:scale-[1.03]"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center p-8">
                        <span className="type-mono-sm uppercase text-gray-500">
                          {project.category}
                        </span>
                      </div>
                    )}
                    <span className="absolute top-4 left-4 px-2.5 py-1 rounded-full bg-ink text-bg border border-dark-outline type-mono-sm uppercase">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                  </div>

                  <div className="p-gutter-md flex flex-col gap-gutter-sm flex-1 justify-between">
                    <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-bg group-hover:translate-x-1 transition-transform duration-150">
                      {project.title}
                    </h2>
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {(project.stack || []).slice(0, 3).map((tech) => (
                          <span
                            key={tech}
                            className="px-3 py-1 rounded-full border border-dark-outline bg-ink text-bg type-mono-sm uppercase"
                          >
                            {tech}
                          </span>
                        ))}
                      </div>
                      <span className="type-mono-sm uppercase text-gray-500">({project.year})</span>
                    </div>
                  </div>
                </Link>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* Bottom Progress Bar */}
      <div className="px-page-margin-mobile lg:px-page-margin pt-2">
        <div className="w-full h-px bg-dark-outline relative overflow-hidden">
          <div
            className="h-0.5 bg-bg origin-left transition-transform duration-75"
            style={{ transform: `scaleX(${Math.max(0.15, progress)})` }}
          />
        </div>
      </div>
    </section>
  );
}
