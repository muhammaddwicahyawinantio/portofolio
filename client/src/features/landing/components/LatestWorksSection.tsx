import { useMemo, useRef, useState, type KeyboardEvent, type TouchEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react';
import { useGSAP } from '@gsap/react';
import { gsap, ScrollTrigger } from '../../../lib/motion.js';
import { useReducedMotion } from '../../../lib/reducedMotion.js';
import { useChromeVisibility } from '../../../app/chromeContext.js';
import type { ProjectItem } from '../../../types/domain.ts';

const PLACEHOLDER_SLOTS: ProjectItem[] = [
  { _id: 'slot-1', title: 'Featured Web Platform', category: 'web-app', year: 2026, slug: '' },
  { _id: 'slot-2', title: 'Editorial Design System', category: 'design-system', year: 2026, slug: '' },
  { _id: 'slot-3', title: 'Interactive 3D Experience', category: '3d-web', year: 2026, slug: '' },
  { _id: 'slot-4', title: 'Full-Stack Commerce', category: 'web-app', year: 2025, slug: '' },
  { _id: 'slot-5', title: 'Motion & Brand Lab', category: 'creative', year: 2025, slug: '' },
];

function clamp01(value: number) {
  return Math.max(0, Math.min(1, value));
}

export function LatestWorksSection({ projects = [] }: { projects?: ProjectItem[] }) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const titleRef = useRef<HTMLDivElement | null>(null);
  const headerRightRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const touchStartXRef = useRef<number | null>(null);

  const reducedMotion = useReducedMotion();
  const { setChromeVisible } = useChromeVisibility();
  const items = useMemo(
    () => (projects.length > 0 ? projects.slice(0, 5) : PLACEHOLDER_SLOTS),
    [projects]
  );

  const [activeIndex, setActiveIndex] = useState(Math.min(1, Math.max(0, items.length - 1)));
  const safeActive = Math.min(activeIndex, Math.max(0, items.length - 1));
  const activeProject = items[safeActive];

  useGSAP(
    () => {
      const section = sectionRef.current;
      if (!section || reducedMotion) return undefined;

      const mm = gsap.matchMedia();

      mm.add('(min-width: 1024px)', () => {
        ScrollTrigger.create({
          trigger: section,
          start: 'top top',
          end: '+=150%',
          pin: true,
          scrub: 0.7,
          onEnter: () => setChromeVisible(false),
          onEnterBack: () => setChromeVisible(false),
          onLeaveBack: () => setChromeVisible(true),
          onUpdate: (self) => {
            const p = self.progress;

            const morph = clamp01(p / 0.45);
            if (titleRef.current) {
              const tx = (1 - morph) * 28;
              const ty = (1 - morph) * 34;
              const sc = 1 + (1 - morph) * 0.65;
              titleRef.current.style.transform = `translate3d(${tx}vw, ${ty}vh, 0) scale(${sc})`;
              titleRef.current.style.transformOrigin = 'left top';
            }

            const rightReveal = clamp01((p - 0.28) / 0.22);
            if (headerRightRef.current) {
              headerRightRef.current.style.opacity = String(rightReveal);
              headerRightRef.current.style.transform = `translate3d(0, ${(1 - rightReveal) * 16}px, 0)`;
            }

            const stageReveal = clamp01((p - 0.35) / 0.27);
            if (stageRef.current) {
              stageRef.current.style.opacity = String(stageReveal);
              stageRef.current.style.transform = `translate3d(0, ${(1 - stageReveal) * 48}px, 0)`;
            }
          },
        });
      });

      return () => mm.revert();
    },
    { scope: sectionRef, dependencies: [reducedMotion] }
  );

  function goPrev() {
    setActiveIndex((prev) => (prev - 1 + items.length) % items.length);
  }

  function goNext() {
    setActiveIndex((prev) => (prev + 1) % items.length);
  }

  function handleTouchStart(e: TouchEvent<HTMLDivElement>) {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  }

  function handleTouchEnd(e: TouchEvent<HTMLDivElement>) {
    if (touchStartXRef.current == null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
    const delta = endX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(delta) > 40) {
      if (delta < 0) goNext();
      else goPrev();
    }
  }

  function handleKeyDown(e: KeyboardEvent<HTMLElement>) {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      goPrev();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      goNext();
    }
  }

  return (
    <section
      id="latest-works"
      ref={sectionRef}
      aria-label="Latest Works"
      onKeyDown={handleKeyDown}
      tabIndex={0}
      className="dark-surface relative min-h-screen bg-ink text-bg px-page-margin-mobile lg:px-page-margin py-gutter-xl flex flex-col justify-between overflow-hidden border-b border-dark-outline focus:outline-none"
    >
      <style>{`
        @keyframes latestWorksMaskReveal {
          from { clip-path: inset(0 100% 0 0); opacity: 0.2; }
          to { clip-path: inset(0 0% 0 0); opacity: 1; }
        }
        .lw-mask-reveal {
          animation: latestWorksMaskReveal 0.55s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        @media (prefers-reduced-motion: reduce) {
          .lw-mask-reveal { animation: none; clip-path: none; opacity: 1; }
        }
      `}</style>

      {/* Top Header Row: Title-to-Header Morph target + VIEW ALL & 01–05 */}
      <div className="relative z-30 flex items-center justify-between pb-gutter-md border-b border-dark-outline">
        <div ref={titleRef} className="will-change-transform">
          <span className="block type-mono-sm uppercase text-gray-500 mb-1">02 / SELECTED WORK</span>
          <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight uppercase text-bg">
            LATEST WORKS
          </h2>
        </div>

        <div
          ref={headerRightRef}
          className="flex items-center gap-4 sm:gap-6 will-change-transform"
        >
          <span className="type-mono-sm uppercase text-bg tabular-nums">
            {String(safeActive + 1).padStart(2, '0')} — {String(items.length).padStart(2, '0')}
          </span>
          <Link
            to="/works"
            className="inline-flex items-center gap-1.5 type-mono-sm uppercase text-bg border border-dark-outline rounded-full px-4 py-1.5 hover:bg-bg hover:text-ink transition-colors duration-150"
          >
            <span>VIEW ALL</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* Center 3D Coverflow Showcase */}
      <div
        ref={stageRef}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="relative z-20 flex-1 flex flex-col items-center justify-center py-gutter-md will-change-transform"
      >
        <div
          className="relative w-full max-w-5xl h-[340px] sm:h-[400px] lg:h-[440px] flex items-center justify-center"
          style={{ perspective: '1200px' }}
        >
          {items.map((project, idx) => {
            let offset = idx - safeActive;
            if (offset > Math.floor(items.length / 2)) offset -= items.length;
            if (offset < -Math.floor(items.length / 2)) offset += items.length;

            const isCenter = offset === 0;
            const isLeft = offset === -1;
            const isRight = offset === 1;
            const isVisibleCard = isCenter || isLeft || isRight;

            let transform = 'translate3d(0, 0, -240px) scale(0.65)';
            let opacity = 0;
            let zIndex = 10;

            if (isCenter) {
              transform = 'translate3d(0, 0, 40px) rotateY(0deg) scale(1)';
              opacity = 1;
              zIndex = 30;
            } else if (isLeft) {
              transform = 'translate3d(-66%, 0, -70px) rotateY(28deg) scale(0.84)';
              opacity = 0.65;
              zIndex = 20;
            } else if (isRight) {
              transform = 'translate3d(66%, 0, -70px) rotateY(-28deg) scale(0.84)';
              opacity = 0.65;
              zIndex = 20;
            }

            const targetHref = project.slug ? `/works/${project.slug}` : '/works';

            return (
              <article
                key={project._id || project.slug || idx}
                style={{
                  transform,
                  opacity,
                  zIndex,
                  pointerEvents: isVisibleCard ? 'auto' : 'none',
                  transition: 'transform 0.55s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.45s ease',
                }}
                className="absolute w-[74vw] sm:w-[340px] lg:w-[400px] aspect-[4/5] max-h-[420px] bg-ink-soft border border-dark-outline rounded overflow-hidden flex flex-col"
              >
                {isCenter ? (
                  <Link to={targetHref} className="relative w-full h-full flex flex-col group">
                    <div className="relative flex-1 overflow-hidden bg-ink">
                      {project.cover?.url ? (
                        <img
                          src={project.cover.url}
                          alt={project.title}
                          loading="lazy"
                          className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all duration-300 group-hover:scale-[1.03]"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col justify-between p-6 bg-ink">
                          <span className="type-mono-sm uppercase text-gray-500">
                            {String(idx + 1).padStart(2, '0')} / {project.category || 'project'}
                          </span>
                          <div className="space-y-2">
                            <div className="h-2.5 w-2/3 bg-gray-300/20" />
                            <div className="h-2 w-1/2 bg-gray-300/10" />
                          </div>
                        </div>
                      )}
                      <span className="absolute top-4 left-4 px-2.5 py-1 rounded-full bg-ink text-bg border border-dark-outline type-mono-sm uppercase">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                    </div>
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    aria-label={`Focus ${project.title}`}
                    className="relative w-full h-full flex flex-col text-left cursor-pointer"
                  >
                    <div className="relative flex-1 overflow-hidden bg-ink">
                      {project.cover?.url ? (
                        <img
                          src={project.cover.url}
                          alt={project.title}
                          loading="lazy"
                          className="w-full h-full object-cover grayscale"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center p-6 bg-ink">
                          <span className="type-mono-sm uppercase text-gray-500">
                            {String(idx + 1).padStart(2, '0')} / {project.category || 'project'}
                          </span>
                        </div>
                      )}
                    </div>
                  </button>
                )}

                {/* Crisp monochrome floor light bar under center card */}
                {isCenter && (
                  <div
                    aria-hidden="true"
                    className="h-0.5 w-full bg-bg/70 shadow-[0_8px_24px_rgba(255,255,255,0.22)]"
                  />
                )}
              </article>
            );
          })}
        </div>

        {/* Masking Text Reveal + Left/Right Controls */}
        <div className="mt-6 w-full max-w-3xl flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-dark-outline pt-5">
          <div className="flex flex-col items-center sm:items-start gap-1 text-center sm:text-left">
            <span className="type-mono-sm uppercase text-gray-500">
              {activeProject?.category || 'SELECTED'} · {activeProject?.year || 2026}
            </span>
            <h3
              key={`title-${safeActive}-${activeProject?.title}`}
              className="lw-mask-reveal font-display text-2xl sm:text-3xl font-semibold tracking-tight text-bg"
            >
              {activeProject?.title}
            </h3>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous project"
              className="h-10 w-10 rounded-full border border-dark-outline flex items-center justify-center text-bg hover:bg-bg hover:text-ink transition-colors"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Next project"
              className="h-10 w-10 rounded-full border border-dark-outline flex items-center justify-center text-bg hover:bg-bg hover:text-ink transition-colors"
            >
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <Link
              to={activeProject?.slug ? `/works/${activeProject.slug}` : '/works'}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-bg text-ink type-mono-sm uppercase hover:bg-gray-200 transition-colors"
            >
              <span>Inspect</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
