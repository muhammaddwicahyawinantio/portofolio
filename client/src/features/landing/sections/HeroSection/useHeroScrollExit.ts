import type { RefObject } from 'react';
import { gsap, useGSAP } from '../../../../lib/gsap.js';
import { EASINGS, HERO_EXIT, MEDIA_QUERIES } from '../../../../constants/motion.js';

export interface HeroExitRefs {
  sectionRef: RefObject<HTMLElement | null>;
  headlineRef: RefObject<HTMLElement | null>;
  subtitleRef: RefObject<HTMLElement | null>;
  ctaRef: RefObject<HTMLElement | null>;
  metaRef: RefObject<HTMLElement | null>;
}

/**
 * Scroll-linked staggered exit for the Hero Section.
 * Headline exits first, followed by FULL-STACK DEVELOPER subtitle, then CTAs last.
 * Uses `ease: 'none'` with `scrub: 0.6` and toggles `pointer-events: none` on CTAs
 * once opacity drops near zero so buttons remain clickable & keyboard-focusable while visible.
 */
export function useHeroScrollExit({
  sectionRef,
  headlineRef,
  subtitleRef,
  ctaRef,
  metaRef,
}: HeroExitRefs) {
  useGSAP(
    () => {
      const section = sectionRef.current;
      const headline = headlineRef.current;
      const subtitle = subtitleRef.current;
      const cta = ctaRef.current;
      const meta = metaRef.current;

      if (!section || !headline || !subtitle || !cta) return undefined;

      const mm = gsap.matchMedia();

      mm.add(MEDIA_QUERIES.motionOk, () => {
        const tl = gsap.timeline({
          defaults: { ease: EASINGS.scrub },
          scrollTrigger: {
            trigger: section,
            start: 'top top',
            end: HERO_EXIT.scrollDistance,
            scrub: HERO_EXIT.scrub,
            invalidateOnRefresh: true,
            onUpdate: () => {
              if (!ctaRef.current) return;
              const currentOpacity = Number(gsap.getProperty(ctaRef.current, 'opacity'));
              ctaRef.current.style.pointerEvents =
                currentOpacity <= HERO_EXIT.pointerEventsCutoff ? 'none' : 'auto';
            },
            onLeaveBack: () => {
              if (ctaRef.current) {
                ctaRef.current.style.pointerEvents = 'auto';
              }
            },
          },
        });

        tl.to(
          headline,
          {
            y: HERO_EXIT.headlineY,
            opacity: 0,
            duration: 0.65,
          },
          0
        )
          .to(
            subtitle,
            {
              y: HERO_EXIT.subtitleY,
              opacity: 0,
              duration: 0.65,
            },
            0.12
          )
          .to(
            cta,
            {
              y: HERO_EXIT.ctaY,
              opacity: 0,
              duration: 0.65,
            },
            0.24
          );

        if (meta) {
          tl.to(
            meta,
            {
              y: HERO_EXIT.metaY,
              opacity: 0,
              duration: 0.6,
            },
            0.2
          );
        }
      });

      mm.add(MEDIA_QUERIES.reducedMotion, () => {
        gsap.set([headline, subtitle, cta, meta].filter(Boolean), {
          clearProps: 'transform,opacity,pointerEvents',
        });
      });

      return () => mm.revert();
    },
    { scope: sectionRef }
  );
}
