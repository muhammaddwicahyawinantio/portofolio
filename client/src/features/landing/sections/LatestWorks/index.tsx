import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowUpRight } from 'lucide-react';
import { getLocalized } from '../../../../lib/i18n.js';
import {
  CoverFlowCarousel,
  type CoverFlowItem,
} from '../../../../components/ui/3-d-coverflow-carousel.js';
import { gsap, requestScrollTriggerRefresh, ScrollTrigger, useGSAP } from '../../../../lib/gsap.js';
import { EASINGS, MEDIA_QUERIES } from '../../../../constants/motion.js';
import { useReducedMotion } from '../../../../lib/reducedMotion.js';
import type { ProjectItem } from '../../../../types/domain.ts';
import type { WorkItem } from '../../../works/types.ts';
import { SilkBackground } from '../../../../components/ui/SilkBackground.jsx';

export interface LatestWorksProps {
  works?: WorkItem[];
  projects?: ProjectItem[];
  isLoading?: boolean;
}

export function LatestWorks({ works, projects = [], isLoading = false }: LatestWorksProps) {
  const { t, i18n } = useTranslation();
  const sectionRef = useRef<HTMLElement | null>(null);
  const headerRef = useRef<HTMLDivElement | null>(null);
  const titleRef = useRef<HTMLHeadingElement | null>(null);
  const eyebrowRef = useRef<HTMLSpanElement | null>(null);
  const controlsRef = useRef<HTMLDivElement | null>(null);
  const galleryWrapRef = useRef<HTMLDivElement | null>(null);
  const parallaxExitRef = useRef<HTMLDivElement | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const reducedMotion = useReducedMotion();

  // Sync strictly with live published featured works from Express API + Admin CRUD (max 5).
  // Falls back to `projects` prop if passed by legacy callers/tests.
  const coverFlowItems = useMemo<CoverFlowItem[]>(() => {
    if (works !== undefined) {
      return works
        .filter((work) => Boolean(work.image?.url))
        .slice(0, 5)
        .map((work) => ({
          id: work._id || work.slug,
          title: getLocalized(work.title, i18n.language),
          img: work.image.url,
          href: work.slug ? `/works/${work.slug}` : '/works',
        }));
    }
    return projects
      .filter((project): project is ProjectItem & { cover: { _id: string; url: string } } =>
        Boolean(project.cover?.url)
      )
      .slice(0, 5)
      .map((project) => ({
        id: project._id || project.slug,
        title: getLocalized(project.title, i18n.language),
        img: project.cover.url,
        href: project.slug ? `/works/${project.slug}` : '/works',
      }));
  }, [works, projects, i18n.language]);

  const count = coverFlowItems.length;

  // Title-to-Header Morph (without pinned scroll):
  // LATEST WORKS starts large in the center, scales down and settles top-left to open space for works.
  useGSAP(
    () => {
      if (isLoading && count === 0) return undefined;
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
            const measureTitle = () => {
              gsap.set(title, { clearProps: 'transform' });
              const secRect = section.getBoundingClientRect();
              const titleRect = title.getBoundingClientRect();
              const isMobile = secRect.width < 768;
              const targetScale = Math.max(
                1.05,
                Math.min(
                  isMobile ? 1.45 : 2.15,
                  (secRect.width * 0.84) / Math.max(1, titleRect.width)
                )
              );
              const dx =
                secRect.left + secRect.width / 2 - (titleRect.left + titleRect.width / 2);
              const dy =
                secRect.top + secRect.height * 0.5 - (titleRect.top + titleRect.height / 2);
              return { dx, dy, targetScale };
            };

            let metrics = measureTitle();

            const metaTargets = [eyebrow, controls].filter(Boolean);
            if (metaTargets.length > 0) {
              gsap.set(metaTargets, { opacity: 0, y: -12 });
            }
            if (galleryWrap) {
              gsap.set(galleryWrap, { opacity: 0, y: 28, scale: 0.96 });
            }

            const MORPH_PORTION = 0.22;
            let lastIdx = -1;

            const tl = gsap.timeline({
              scrollTrigger: {
                trigger: section,
                start: 'top top',
                end: () => {
                  if (count <= 1) return '+=100%';
                  const perSlide = window.innerWidth < 768 ? 55 : 70;
                  return `+=${Math.max(140, count * perSlide)}%`;
                },
                pin: true,
                scrub: 0.5,
                anticipatePin: 1,
                refreshPriority: 30,
                invalidateOnRefresh: true,
                onRefreshInit: () => {
                  const saved = tl.progress();
                  metrics = measureTitle();
                  tl.invalidate();
                  tl.progress(1).progress(saved);
                },
                onUpdate: (self) => {
                  if (count > 1) {
                    const slideProgress = Math.min(
                      1,
                      Math.max(0, (self.progress - MORPH_PORTION) / (1 - MORPH_PORTION))
                    );
                    const nextIdx = Math.min(count - 1, Math.floor(slideProgress * count));
                    if (nextIdx !== lastIdx) {
                      lastIdx = nextIdx;
                      setActiveIndex(nextIdx);
                    }
                  }
                },
                onLeave: () => {
                  if (count > 1) {
                    lastIdx = count - 1;
                    setActiveIndex(count - 1);
                  }
                },
                onLeaveBack: () => {
                  if (count > 1) {
                    lastIdx = 0;
                    setActiveIndex(0);
                  }
                },
              },
            });

            // 1. Fase Morph (0% -> 16% pin): tengah besar -> tengah atas kecil
            tl.fromTo(
              title,
              {
                x: () => metrics.dx,
                y: () => metrics.dy,
                scale: () => metrics.targetScale,
                transformOrigin: 'center center',
              },
              { x: 0, y: 0, scale: 1, ease: EASINGS.heavyInOut, duration: 0.16 },
              0
            );

            // 2. Meta & CoverFlowCarousel muncul halus dari bawah (10% -> 22% pin)
            if (metaTargets.length > 0) {
              tl.to(
                metaTargets,
                { opacity: 1, y: 0, ease: EASINGS.heavyOut, duration: 0.1, stagger: 0.02 },
                0.1
              );
            }

            if (galleryWrap) {
              tl.to(
                galleryWrap,
                { opacity: 1, y: 0, scale: 1, ease: EASINGS.heavyOut, duration: 0.1 },
                0.12
              );
            }

            // 3. Sisa durasi pin (22% -> 100%) untuk scrub slide image project
            tl.to({}, { duration: 0.78 }, MORPH_PORTION);
          }

          return undefined;
        }
      );

      requestScrollTriggerRefresh();

      return () => mm.revert();
    },
    { scope: sectionRef, dependencies: [count, isLoading] }
  );

  const safeActive = Math.min(activeIndex, Math.max(0, count - 1));
  const activeLabel = String(count > 0 ? safeActive + 1 : 0).padStart(2, '0');
  const totalLabel = String(count).padStart(2, '0');

  return (
    <section
      id="latest-works"
      ref={sectionRef}
      aria-label="Latest Works Showcase"
      className="relative h-svh min-h-[600px] w-full bg-bg text-ink overflow-hidden flex flex-col pb-6"
    >
      <SilkBackground />
      <div ref={parallaxExitRef} className="relative z-10 flex-1 min-h-0 flex flex-col w-full will-change-transform">
        {/* Top Swiss Editorial Header (centered top-center) */}
      <div
        ref={headerRef}
        className="relative z-20 shrink-0 px-page-margin-mobile lg:px-page-margin pt-20 lg:pt-24 pb-4 flex flex-col items-center justify-center gap-3 text-center"
      >
        <h2
          ref={titleRef}
          className="font-display text-[clamp(2rem,8vw,3rem)] sm:text-4xl lg:text-5xl font-bold tracking-tight uppercase text-ink text-center will-change-transform"
        >
          {t('home.latestWorks.title')}
        </h2>

        <div ref={controlsRef} className="flex items-center justify-center gap-4 sm:gap-6">
          <span className="type-mono-sm uppercase text-ink tabular-nums">
            {activeLabel} <span className="text-gray-500">/</span> {totalLabel}
          </span>
          <Link
            to="/works"
            className="group inline-flex items-center gap-1.5 type-mono-sm uppercase text-ink border border-line rounded-full px-4 py-2 hover:bg-ink hover:text-bg transition-colors duration-150"
          >
            <span>{t('home.latestWorks.viewAll')}</span>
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
            className="w-[80vw] sm:w-[64vw] md:w-[500px] lg:w-[600px] xl:w-[660px] aspect-[16/10] rounded-lg border border-line bg-gray-100 animate-pulse"
          />
        ) : count === 0 ? (
          <div className="py-20 flex flex-col items-center justify-center gap-4 text-center">
            <span className="type-mono-sm uppercase text-gray-700">{t('home.latestWorks.empty')}</span>
            <Link
              to="/works"
              className="inline-flex items-center gap-1.5 type-mono-sm uppercase text-ink border border-line rounded-full px-5 py-2.5 hover:bg-ink hover:text-bg transition-colors duration-150"
            >
              <span>{t('home.latestWorks.openArchive')}</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        ) : (
          <CoverFlowCarousel
            items={coverFlowItems}
            activeIndex={reducedMotion ? undefined : safeActive}
            autoplay={false}
            showArrows={false}
            theme="light"
            onActiveIndexChange={setActiveIndex}
            className="w-full"
          />
        )}
      </div>

      <div
        aria-hidden="true"
        className="pointer-events-none shrink-0 px-page-margin-mobile lg:px-page-margin pt-2 pb-1 flex flex-col items-center justify-center gap-1.5"
      >
        <span className="type-mono-sm text-[11px] uppercase tracking-[0.22em] text-gray-500">
          Scroll more
        </span>
        <span className="block w-px h-5 bg-gray-400 motion-safe:animate-pulse" />
        <span className="type-mono-sm text-[11px] leading-none text-gray-500 motion-safe:animate-bounce">
          ↓
        </span>
      </div>
      </div>
    </section>
  );
}
