import type { RefObject } from 'react';
import { gsap, requestScrollTriggerRefresh, useGSAP } from '../../lib/gsap.js';
import { EASINGS, MEDIA_QUERIES } from '../../constants/motion.js';

export interface UseAboutPageAnimationsOptions {
  rootRef: RefObject<HTMLDivElement | null>;
  depsKey: string;
}

/**
 * Scroll choreography for /about (Opsi 1 — Sticky Split Editorial + Dual-Tone):
 * - Masked headline reveal
 * - Portrait clip-path wipe + subtle scroll parallax
 * - Numbered biography staggered reveals
 * - Scroll-scrubbed reading line on Experience timeline
 * - Staggered Education & Tech Stack row reveals
 */
export function useAboutPageAnimations({
  rootRef,
  depsKey,
}: UseAboutPageAnimationsOptions) {
  useGSAP(
    () => {
      const root = rootRef.current;
      if (!root) return undefined;

      const mm = gsap.matchMedia();

      mm.add(MEDIA_QUERIES.motionOk, () => {
        // 1) Headline mask reveal
        const maskLines = root.querySelectorAll<HTMLElement>('.about-mask-line');
        if (maskLines.length > 0) {
          gsap.fromTo(
            maskLines,
            { yPercent: 105 },
            {
              yPercent: 0,
              duration: 0.85,
              stagger: 0.09,
              ease: EASINGS.heavyOut,
              clearProps: 'transform',
            }
          );
        }

        // 2) Portrait clip-path wipe + subtle scroll parallax
        const portraitFrame = root.querySelector<HTMLElement>('.about-portrait-frame');
        const portraitImg = root.querySelector<HTMLElement>('.about-portrait-img');
        if (portraitFrame) {
          gsap.fromTo(
            portraitFrame,
            { clipPath: 'inset(100% 0% 0% 0%)' },
            {
              clipPath: 'inset(0% 0% 0% 0%)',
              duration: 0.95,
              ease: EASINGS.heavyInOut,
              clearProps: 'clipPath',
            }
          );
        }
        if (portraitImg && portraitFrame) {
          gsap.fromTo(
            portraitImg,
            { yPercent: -6, scale: 1.08 },
            {
              yPercent: 6,
              scale: 1.02,
              ease: 'none',
              scrollTrigger: {
                trigger: portraitFrame,
                start: 'top bottom',
                end: 'bottom top',
                scrub: true,
                invalidateOnRefresh: true,
              },
            }
          );
        }

        // 3) Numbered biography items
        const bioItems = root.querySelectorAll<HTMLElement>('.about-bio-item');
        if (bioItems.length > 0) {
          gsap.fromTo(
            bioItems,
            { y: 24, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.65,
              stagger: 0.08,
              ease: EASINGS.heavyOut,
              scrollTrigger: {
                trigger: bioItems[0],
                start: 'top 86%',
                once: true,
              },
            }
          );
        }

        // 4) Scroll-scrubbed reading line on Experience timeline
        const expSection = root.querySelector<HTMLElement>('.about-exp-section');
        const expRail = root.querySelector<HTMLElement>('.about-exp-rail');
        if (expSection && expRail) {
          gsap.fromTo(
            expRail,
            { scaleY: 0, transformOrigin: 'top center' },
            {
              scaleY: 1,
              ease: 'none',
              scrollTrigger: {
                trigger: expSection,
                start: 'top 72%',
                end: 'bottom 65%',
                scrub: true,
                invalidateOnRefresh: true,
              },
            }
          );
        }

        const expItems = root.querySelectorAll<HTMLElement>('.about-exp-item');
        if (expItems.length > 0) {
          gsap.fromTo(
            expItems,
            { y: 24, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.6,
              stagger: 0.07,
              ease: EASINGS.heavyOut,
              scrollTrigger: {
                trigger: expItems[0],
                start: 'top 85%',
                once: true,
              },
            }
          );
        }

        // 5) Staggered Education & Tech Stack reveals
        const eduItems = root.querySelectorAll<HTMLElement>('.about-edu-item');
        if (eduItems.length > 0) {
          gsap.fromTo(
            eduItems,
            { y: 22, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.6,
              stagger: 0.06,
              ease: EASINGS.heavyOut,
              scrollTrigger: {
                trigger: eduItems[0],
                start: 'top 85%',
                once: true,
              },
            }
          );
        }

        const skillGroups = root.querySelectorAll<HTMLElement>('.about-skill-group');
        if (skillGroups.length > 0) {
          gsap.fromTo(
            skillGroups,
            { y: 22, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.6,
              stagger: 0.06,
              ease: EASINGS.heavyOut,
              scrollTrigger: {
                trigger: skillGroups[0],
                start: 'top 85%',
                once: true,
              },
            }
          );
        }
      });

      mm.add(MEDIA_QUERIES.reducedMotion, () => {
        const targets = root.querySelectorAll<HTMLElement>(
          '.about-mask-line, .about-portrait-frame, .about-portrait-img, .about-bio-item, .about-exp-rail, .about-exp-item, .about-edu-item, .about-skill-group'
        );
        gsap.set(targets, { clearProps: 'transform,opacity,clipPath' });
      });

      requestScrollTriggerRefresh();

      return () => mm.revert();
    },
    { scope: rootRef, dependencies: [depsKey] }
  );
}
