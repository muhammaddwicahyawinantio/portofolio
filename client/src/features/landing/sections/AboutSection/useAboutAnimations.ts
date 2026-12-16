import { useEffect, type RefObject } from 'react';
import { gsap, requestScrollTriggerRefresh, ScrollTrigger, useGSAP } from '../../../../lib/gsap.js';
import { EASINGS, MEDIA_QUERIES } from '../../../../constants/motion.js';

export interface UseProcessAnimationsOptions {
  sectionRef: RefObject<HTMLElement | null>;
  videoRef: RefObject<HTMLVideoElement | null>;
  titleRef: RefObject<HTMLHeadingElement | null>;
  scrollCueRef: RefObject<HTMLDivElement | null>;
  counterWrapRef: RefObject<HTMLDivElement | null>;
  progressWrapRef: RefObject<HTMLDivElement | null>;
  progressFillRef: RefObject<HTMLDivElement | null>;
  contentGridRef: RefObject<HTMLDivElement | null>;
  digitMaskRef: RefObject<HTMLSpanElement | null>;
  labelMaskRef: RefObject<HTMLSpanElement | null>;
  descRef: RefObject<HTMLParagraphElement | null>;
  deliverablesRef: RefObject<HTMLUListElement | null>;
  activeStage: number;
  onStageChange: (stage: number) => void;
  setChromeVisible: (visible: boolean) => void;
}

function resolveStageFromProgress(progress: number): number {
  if (progress < 0.425) return 0;
  if (progress < 0.6) return 1;
  if (progress < 0.775) return 2;
  return 3;
}

export function useAboutAnimations({
  sectionRef,
  videoRef,
  titleRef,
  scrollCueRef,
  counterWrapRef,
  progressWrapRef,
  progressFillRef,
  contentGridRef,
  digitMaskRef,
  labelMaskRef,
  descRef,
  deliverablesRef,
  activeStage,
  onStageChange,
  setChromeVisible,
}: UseProcessAnimationsOptions) {
  useGSAP(
    () => {
      const section = sectionRef.current;
      const video = videoRef.current;
      const title = titleRef.current;
      const scrollCue = scrollCueRef.current;
      const counterWrap = counterWrapRef.current;
      const progressWrap = progressWrapRef.current;
      const progressFill = progressFillRef.current;
      const contentGrid = contentGridRef.current;
      if (!section || !title) return undefined;

      const mm = gsap.matchMedia();

      mm.add(MEDIA_QUERIES.motionOk, () => {
        const ctx = gsap.context(() => {
          // Entry parallax as #about rises from bottom of viewport to top:0 before pin engages
          // Base scale 1.36 crops baked-in cinematic letterbox bars from aboutsection.mp4
          if (video) {
            gsap.fromTo(
                video,
              { yPercent: -6, scale: 1.54 },
              {
                yPercent: 0,
                scale: 1.36,
                ease: 'none',
                scrollTrigger: {
                  trigger: section,
                  start: 'top bottom',
                  end: 'top top',
                  scrub: true,
                  refreshPriority: 20,
                  invalidateOnRefresh: true,
                },
              }
            );

            // Exit parallax triggered strictly when the next section (#creative) rises into view
            const nextSection = document.getElementById('creative') ?? section.nextElementSibling;
            if (nextSection) {
              gsap.fromTo(
                video,
                { yPercent: 0, scale: 1.36 },
                {
                  yPercent: 6,
                  scale: 1.54,
                  ease: 'none',
                  immediateRender: false,
                  scrollTrigger: {
                    trigger: nextSection,
                    start: 'top bottom',
                    end: 'top top',
                    scrub: true,
                    refreshPriority: 15,
                    invalidateOnRefresh: true,
                  },
                }
              );
            }
          }

          const measureTitle = () => {
            gsap.set(title, { clearProps: 'transform' });
            const secRect = section.getBoundingClientRect();
            const titleRect = title.getBoundingClientRect();
            const isMobile = secRect.width < 640;
            const introScale = Math.min(
              isMobile ? 1.45 : 1.05,
              (secRect.width * 0.88) / Math.max(1, titleRect.width)
            );
            const smallFontScale = Math.max(
              isMobile ? 0.26 : 0.16,
              Math.min(
                isMobile ? 0.42 : 0.28,
                (isMobile ? 28 : 22) / Math.max(1, titleRect.height * 0.72)
              )
            );
            const introX = 0;
            const introY =
              secRect.height * 0.54 - (titleRect.top - secRect.top + (titleRect.height * introScale) / 2);
            return { introX, introY, introScale, smallFontScale };
          };

          let metrics = measureTitle();

          const morphTl = gsap.timeline({ paused: true });
          morphTl
            .fromTo(
              title,
              {
                x: () => metrics.introX,
                y: () => metrics.introY,
                scale: () => metrics.introScale,
                transformOrigin: 'center top',
              },
              {
                x: 0,
                y: 0,
                scale: () => metrics.smallFontScale,
                ease: EASINGS.heavyInOut,
                duration: 0.45,
              },
              0.55
            )
            .fromTo(
              scrollCue,
              { opacity: 1, y: 0 },
              { opacity: 0, y: -14, ease: EASINGS.heavyOut, duration: 0.28 },
              0.55
            )
            .fromTo(
              [counterWrap, progressWrap, contentGrid].filter(Boolean),
              { opacity: 0, y: 20 },
              { opacity: 1, y: 0, ease: EASINGS.heavyOut, duration: 0.35, stagger: 0.06 },
              0.72
            );

          morphTl.progress(0);
          if (progressFill) {
            gsap.set(progressFill, { scaleX: 0.25, transformOrigin: 'left center' });
          }

          let lastStage = 0;

          ScrollTrigger.create({
            trigger: section,
            start: 'top top',
            end: '+=450%',
            pin: true,
            scrub: 0.9,
            anticipatePin: 1,
            refreshPriority: 20,
            invalidateOnRefresh: true,
            onRefreshInit: () => {
              const saved = morphTl.progress();
              metrics = measureTitle();
              morphTl.invalidate();
              morphTl.progress(1).progress(saved);
            },
            onEnter: () => setChromeVisible(false),
            onEnterBack: () => setChromeVisible(false),
            onLeave: () => setChromeVisible(true),
            onLeaveBack: () => setChromeVisible(true),
            onUpdate: (self) => {
              // 0% - 25% covers Intro (0-15%) + Morph (15-25%)
              const morphProgress = Math.min(1, Math.max(0, self.progress / 0.25));
              morphTl.progress(morphProgress);

              const nextStage = resolveStageFromProgress(self.progress);
              if (nextStage !== lastStage) {
                lastStage = nextStage;
                onStageChange(nextStage);
              }
            },
          });
        }, section);

        return () => ctx.revert();
      });

      mm.add(MEDIA_QUERIES.reducedMotion, () => {
        setChromeVisible(true);
        gsap.set([video, title, counterWrap, progressWrap, contentGrid].filter(Boolean), {
          clearProps: 'transform,opacity',
        });
        if (scrollCue) gsap.set(scrollCue, { opacity: 0 });
        if (progressFill) gsap.set(progressFill, { scaleX: 1, transformOrigin: 'left center' });
      });

      requestScrollTriggerRefresh();

      return () => {
        mm.revert();
      };
    },
    { scope: sectionRef, dependencies: [onStageChange, setChromeVisible] }
  );

  // Odometer vertical slide, progress line fill & staggered text reveal on stage transitions
  useEffect(() => {
    if (
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia(MEDIA_QUERIES.reducedMotion).matches
    ) {
      return undefined;
    }

    const ctx = gsap.context(() => {
      if (progressFillRef.current) {
        gsap.to(progressFillRef.current, {
          scaleX: (activeStage + 1) * 0.25,
          duration: 0.55,
          ease: EASINGS.heavyOut,
          overwrite: 'auto',
        });
      }

      const maskTargets = [digitMaskRef.current, labelMaskRef.current].filter(Boolean);
      if (maskTargets.length > 0) {
        gsap.fromTo(
          maskTargets,
          { yPercent: 100 },
          {
            yPercent: 0,
            duration: 0.45,
            ease: EASINGS.heavyOut,
            overwrite: 'auto',
          }
        );
      }

      if (descRef.current) {
        gsap.fromTo(
          descRef.current,
          { opacity: 0, y: 16 },
          { opacity: 1, y: 0, duration: 0.45, ease: EASINGS.heavyOut, overwrite: 'auto' }
        );
      }

      const items = deliverablesRef.current?.querySelectorAll('li');
      if (items && items.length > 0) {
        gsap.fromTo(
          items,
          { opacity: 0, y: 12 },
          {
            opacity: 1,
            y: 0,
            duration: 0.38,
            stagger: 0.09,
            delay: 0.1,
            ease: EASINGS.heavyOut,
            overwrite: 'auto',
          }
        );
      }
    }, sectionRef);

    return () => ctx.revert();
  }, [
    activeStage,
    deliverablesRef,
    descRef,
    digitMaskRef,
    labelMaskRef,
    progressFillRef,
    sectionRef,
  ]);
}
