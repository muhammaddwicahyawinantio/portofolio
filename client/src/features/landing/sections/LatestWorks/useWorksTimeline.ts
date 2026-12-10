import type { RefObject } from 'react';
import { gsap, useGSAP } from '../../../../lib/gsap.js';
import {
  EASINGS,
  LATEST_WORKS_MOTION,
  MEDIA_QUERIES,
} from '../../../../constants/motion.js';

export interface WorksTimelineRefs {
  sectionRef: RefObject<HTMLElement | null>;
  headerSlotRef: RefObject<HTMLDivElement | null>;
  morphTitleRef: RefObject<HTMLHeadingElement | null>;
  eyebrowRef: RefObject<HTMLSpanElement | null>;
  headerRightRef: RefObject<HTMLDivElement | null>;
  stageWrapRef: RefObject<HTMLDivElement | null>;
  footerBarRef: RefObject<HTMLDivElement | null>;
}

/**
 * Master pinned timeline for Latest Works:
 * 1) Scrubs background polarity transition from light (#FAFAFA) to dark (#0A0A0A).
 * 2) Reveals oversized "LATEST WORKS" in viewport center via clip-path mask, then
 *    morphs it (scale down + x/y shift) into the top-left header slot using dynamic
 *    `getBoundingClientRect()` deltas and `invalidateOnRefresh: true`.
 * 3) Slides in `01 / 05` + `VIEW ALL` on the right as the title docks left.
 * 4) Rises the 3D coverflow stage from below + deep Z before handing over to horizontal drag/keys
 *    and releasing the pin cleanly into AboutSection.
 */
export function useWorksTimeline({
  sectionRef,
  headerSlotRef,
  morphTitleRef,
  eyebrowRef,
  headerRightRef,
  stageWrapRef,
  footerBarRef,
}: WorksTimelineRefs) {
  useGSAP(
    () => {
      const section = sectionRef.current;
      const slot = headerSlotRef.current;
      const title = morphTitleRef.current;
      const eyebrow = eyebrowRef.current;
      const headerRight = headerRightRef.current;
      const stageWrap = stageWrapRef.current;
      const footerBar = footerBarRef.current;

      if (!section || !slot || !title || !headerRight || !stageWrap || !footerBar) {
        return undefined;
      }

      const mm = gsap.matchMedia();

      mm.add(
        {
          isDesktop: `${MEDIA_QUERIES.desktop} and ${MEDIA_QUERIES.motionOk}`,
          isTablet: `${MEDIA_QUERIES.tablet} and ${MEDIA_QUERIES.motionOk}`,
          isMobileMotion: `${MEDIA_QUERIES.mobile} and ${MEDIA_QUERIES.motionOk}`,
          isReduced: MEDIA_QUERIES.reducedMotion,
        },
        (context) => {
          const { isDesktop, isTablet, isMobileMotion, isReduced } = context.conditions ?? {};

          if (isReduced) {
            gsap.set(section, { backgroundColor: '#0a0a0a' });
            gsap.set([title, eyebrow, headerRight, stageWrap, footerBar].filter(Boolean), {
              clearProps: 'transform,opacity,clipPath',
            });
            return undefined;
          }

          if (isMobileMotion) {
            gsap.set(section, { backgroundColor: '#0a0a0a' });
            gsap.from(title, {
              clipPath: 'inset(0 100% 0 0)',
              x: -20,
              opacity: 0,
              duration: 0.75,
              ease: EASINGS.reveal,
              scrollTrigger: {
                trigger: section,
                start: 'top 78%',
                once: true,
              },
            });
            gsap.from(stageWrap, {
              y: 44,
              opacity: 0,
              duration: 0.8,
              ease: EASINGS.heavyOut,
              scrollTrigger: {
                trigger: section,
                start: 'top 70%',
                once: true,
              },
            });
            return undefined;
          }

          if (!isDesktop && !isTablet) return undefined;

          const pinDistance = isDesktop
            ? LATEST_WORKS_MOTION.pinDistanceDesktop
            : LATEST_WORKS_MOTION.pinDistanceTablet;

          let startMetrics = { x: 0, y: 0, scale: 1 };

          const computeTitleStartMetrics = () => {
            gsap.set(title, { x: 0, y: 0, scale: 1, transformOrigin: 'left top' });
            const sectionRect = section.getBoundingClientRect();
            const titleRect = title.getBoundingClientRect();

            const viewportW = window.innerWidth;
            const viewportH = window.innerHeight;

            const maxHeroWidth = viewportW * (isDesktop ? 0.82 : 0.86);
            const targetScale = Math.max(
              1.35,
              Math.min(isDesktop ? 2.65 : 2.05, maxHeroWidth / Math.max(1, titleRect.width))
            );

            const scaledW = titleRect.width * targetScale;
            const scaledH = titleRect.height * targetScale;

            const currentLeftInSection = titleRect.left - sectionRect.left;
            const currentTopInSection = titleRect.top - sectionRect.top;

            const desiredCenterLeft = (viewportW - scaledW) * 0.5;
            const desiredCenterTop = (viewportH - scaledH) * 0.46;

            startMetrics = {
              x: desiredCenterLeft - currentLeftInSection,
              y: desiredCenterTop - currentTopInSection,
              scale: targetScale,
            };
          };

          computeTitleStartMetrics();

          const tl = gsap.timeline({
            scrollTrigger: {
              trigger: section,
              start: 'top top',
              end: pinDistance,
              pin: true,
              scrub: LATEST_WORKS_MOTION.scrub,
              anticipatePin: LATEST_WORKS_MOTION.anticipatePin,
              invalidateOnRefresh: true,
              onRefreshInit: computeTitleStartMetrics,
            },
          });

          // 0.00 -> 0.14: Background scrubs cleanly from light (#FAFAFA) to editorial dark (#0A0A0A)
          // while centered oversized "LATEST WORKS" unmasks left -> right.
          tl.fromTo(
            section,
            { backgroundColor: '#fafafa' },
            { backgroundColor: '#0a0a0a', duration: 0.16, ease: EASINGS.scrub },
            0
          );

          if (eyebrow) {
            tl.fromTo(
              eyebrow,
              { opacity: 0, y: 10 },
              { opacity: 1, y: 0, duration: 0.14, ease: EASINGS.scrub },
              0.34
            );
          }

          tl.fromTo(
            title,
            {
              x: () => startMetrics.x,
              y: () => startMetrics.y,
              scale: () => startMetrics.scale,
              transformOrigin: 'left top',
              clipPath: 'inset(0 100% 0 0)',
            },
            {
              clipPath: 'inset(0 0% 0 0)',
              duration: 0.16,
              ease: EASINGS.scrub,
            },
            0.02
          );

          // 0.20 -> 0.50: Title morphs (scales down & translates) into top-left header slot
          tl.to(
            title,
            {
              x: 0,
              y: 0,
              scale: 1,
              duration: 0.3,
              ease: EASINGS.heavyInOut,
            },
            0.2
          );

          // 0.36 -> 0.54: Right header controls (01 / 05 + VIEW ALL) slide in from right
          tl.fromTo(
            headerRight,
            {
              opacity: 0,
              x: LATEST_WORKS_MOTION.headerRightSlideXPx,
            },
            {
              opacity: 1,
              x: 0,
              duration: 0.18,
              ease: EASINGS.heavyOut,
            },
            0.36
          );

          // 0.38 -> 0.68: 3D Coverflow stage rises from bottom + deep Z
          tl.fromTo(
            stageWrap,
            {
              opacity: 0,
              y: LATEST_WORKS_MOTION.entryYOffsetPx,
              scale: 0.94,
            },
            {
              opacity: 1,
              y: 0,
              scale: 1,
              duration: 0.3,
              ease: EASINGS.heavyOut,
            },
            0.38
          );

          tl.fromTo(
            footerBar,
            { opacity: 0, y: 28 },
            { opacity: 1, y: 0, duration: 0.22, ease: EASINGS.heavyOut },
            0.5
          );

          // 0.72 -> 1.00: Settled interactive dwell window while pinned so user can inspect/drag
          // cards seamlessly before pin releases naturally into AboutSection.
          tl.to({}, { duration: 0.28 }, 0.72);

          return undefined;
        }
      );

      return () => mm.revert();
    },
    { scope: sectionRef }
  );
}
