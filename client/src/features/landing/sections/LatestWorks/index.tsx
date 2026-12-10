import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import {
  CoverFlowCarousel,
  type CoverFlowItem,
} from '../../../../components/ui/3-d-coverflow-carousel.js';
import { gsap, useGSAP } from '../../../../lib/gsap.js';
import { EASINGS, MEDIA_QUERIES } from '../../../../constants/motion.js';
import type { ProjectItem } from '../../../../types/domain.ts';

export interface LatestWorksProps {
  projects?: ProjectItem[];
  isLoading?: boolean;
}

export function LatestWorks({ projects = [], isLoading = false }: LatestWorksProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const headerRef = useRef<HTMLDivElement | null>(null);
  const titleRef = useRef<HTMLHeadingElement | null>(null);
  const eyebrowRef = useRef<HTMLSpanElement | null>(null);
  const controlsRef = useRef<HTMLDivElement | null>(null);
  const galleryWrapRef = useRef<HTMLDivElement | null>(null);
  const parallaxExitRef = useRef<HTMLDivElement | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  // Sync strictly with live published projects from Express API + Admin CRUD.
  // If a project or its cover image is edited/deleted in Admin, it updates immediately here.
  const coverFlowItems = useMemo<CoverFlowItem[]>(
    () =>
      projects
        .filter((project): project is ProjectItem & { cover: { _id: string; url: string } } =>
          Boolean(project.cover?.url)
        )
        .map((project) => ({
          id: project._id || project.slug,
          title: project.title,
          img: project.cover.url,
          href: project.slug ? `/works/${project.slug}` : '/works',
        })),
    [projects]
  );

  const count = coverFlowItems.length;

  // Title-to-Header Morph (without pinned scroll):
  // LATEST WORKS starts large in the center, scales down and settles top-left to open space for works.
  useGSAP(
    () => {
      const section = sectionRef.current;
      const header = headerRef.current;
      const title = titleRef.current;
      const eyebrow = eyebrowRef.current;
      const controls = controlsRef.current;
      const galleryWrap = galleryWrapRef.current;
      if (!section || !header || !title) return undefined;

      const mm = gsap.matchMedia();

      mm.add(
        {
          isMotionOk: MEDIA_QUERIES.motionOk,
          isReduced: MEDIA_QUERIES.reducedMotion,
        },
        (context) => {
          const { isMotionOk, isReduced } = context.conditions ?? {};

          if (isReduced) {
            gsap.set([title, eyebrow, controls, galleryWrap].filter(Boolean), {
              clearProps: 'transform,opacity',
            });
            return undefined;
          }

          if (isMotionOk) {
            gsap.set(title, { clearProps: 'transform' });
            const secRect = section.getBoundingClientRect();
            const titleRect = title.getBoundingClientRect();
            const targetScale = Math.max(
              1.15,
              Math.min(2.1, (secRect.width * 0.72) / Math.max(1, titleRect.width))
            );
            const dx =
              secRect.left + secRect.width / 2 - (titleRect.left + titleRect.width / 2);
            const dy =
              secRect.top + secRect.height * 0.42 - (titleRect.top + titleRect.height / 2);

            const tl = gsap.timeline({
              scrollTrigger: {
                trigger: section,
                start: 'top 78%',
                end: 'top 12%',
                scrub: 0.7,
                invalidateOnRefresh: true,
              },
            });

            tl.fromTo(
              title,
              { x: dx, y: dy, scale: targetScale, transformOrigin: 'center center' },
              { x: 0, y: 0, scale: 1, ease: EASINGS.heavyOut, duration: 0.75 },
              0
            );

            const metaTargets = [eyebrow, controls].filter(Boolean);
            if (metaTargets.length > 0) {
              tl.fromTo(
                metaTargets,
                { opacity: 0, y: -12 },
                { opacity: 1, y: 0, ease: EASINGS.heavyOut, duration: 0.45, stagger: 0.08 },
                0.45
              );
            }

            if (galleryWrap) {
              tl.fromTo(
                galleryWrap,
                { opacity: 0, y: 44, scale: 0.96 },
                { opacity: 1, y: 0, scale: 1, ease: EASINGS.heavyOut, duration: 0.55 },
                0.4
              );
            }

            // Section-to-section parallax exit as AboutSection ("The Process") rises over LatestWorks
            const parallaxExit = parallaxExitRef.current;
            if (parallaxExit) {
              gsap.fromTo(
                parallaxExit,
                { yPercent: 0, scale: 1, opacity: 1 },
                {
                  yPercent: 18,
                  scale: 0.94,
                  opacity: 0.35,
                  ease: 'none',
                  scrollTrigger: {
                    trigger: section,
                    start: 'bottom bottom',
                    end: 'bottom top',
                    scrub: true,
                    invalidateOnRefresh: true,
                  },
                }
              );
            }
          }

          return undefined;
        }
      );

      return () => mm.revert();
    },
    { scope: sectionRef, dependencies: [count] }
  );

  const safeActive = Math.min(activeIndex, Math.max(0, count - 1));
  const activeLabel = String(count > 0 ? safeActive + 1 : 0).padStart(2, '0');
  const totalLabel = String(count).padStart(2, '0');

  return (
    <section
      id="latest-works"
      ref={sectionRef}
      aria-label="Latest Works Showcase"
      className="dark-surface relative min-h-screen w-full bg-ink text-bg border-b border-dark-outline overflow-hidden flex flex-col pb-gutter-xl"
    >
      <div ref={parallaxExitRef} className="flex-1 flex flex-col w-full will-change-transform">
        {/* Top Swiss Editorial Header (no horizontal divider line) */}
      <div
        ref={headerRef}
        className="relative z-20 shrink-0 px-page-margin-mobile lg:px-page-margin pt-24 lg:pt-28 pb-gutter-md flex flex-wrap items-end justify-between gap-4"
      >
        <div className="flex flex-col gap-1">
          <span ref={eyebrowRef} className="type-mono-sm uppercase text-gray-500">
            02 / SELECTED WORK
          </span>
          <h2
            ref={titleRef}
            className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight uppercase text-bg will-change-transform"
          >
            LATEST WORKS
          </h2>
        </div>

        <div ref={controlsRef} className="flex items-center gap-4 sm:gap-6">
          <span className="type-mono-sm uppercase text-bg tabular-nums">
            {activeLabel} <span className="text-gray-500">/</span> {totalLabel}
          </span>
          <Link
            to="/works"
            className="group inline-flex items-center gap-1.5 type-mono-sm uppercase text-bg border border-dark-outline rounded-full px-4 py-2 hover:bg-bg hover:text-ink transition-colors duration-150"
          >
            <span>VIEW ALL</span>
            <ArrowUpRight
              className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              aria-hidden="true"
            />
          </Link>
        </div>
      </div>

      {/* 3D Coverflow Carousel Showcase (Landscape Image + Project Title + /works/:slug Link) */}
      <div
        ref={galleryWrapRef}
        className="flex-1 min-h-0 w-full flex items-center justify-center px-page-margin-mobile lg:px-page-margin"
      >
        {isLoading && count === 0 ? (
          <div
            aria-busy="true"
            aria-label="Loading latest projects"
            className="w-[84vw] sm:w-[70vw] md:w-[600px] lg:w-[740px] xl:w-[820px] aspect-[16/10] rounded-lg border border-dark-outline bg-ink-soft animate-pulse"
          />
        ) : count === 0 ? (
          <div className="py-20 flex flex-col items-center justify-center gap-4 text-center">
            <span className="type-mono-sm uppercase text-gray-500">NO PUBLISHED PROJECTS YET</span>
            <Link
              to="/works"
              className="inline-flex items-center gap-1.5 type-mono-sm uppercase text-bg border border-dark-outline rounded-full px-5 py-2.5 hover:bg-bg hover:text-ink transition-colors duration-150"
            >
              <span>OPEN WORKS ARCHIVE</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        ) : (
          <CoverFlowCarousel
            items={coverFlowItems}
            autoplay
            autoplayDelay={4500}
            onActiveIndexChange={setActiveIndex}
            className="w-full"
          />
        )}
      </div>
      </div>
    </section>
  );
}
