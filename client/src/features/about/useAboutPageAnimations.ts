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

        const observers: IntersectionObserver[] = [];

        const revealGroup = (elements: NodeListOf<HTMLElement>, yOffset = 18) => {
          const items = Array.from(elements);
          if (items.length === 0) return;

          if (typeof IntersectionObserver === 'undefined') {
            gsap.set(items, { clearProps: 'transform,opacity' });
            return;
          }

          const pending = new Set<HTMLElement>();
          const viewH = window.innerHeight || 800;

          items.forEach((el, idx) => {
            const rect = el.getBoundingClientRect();
            if (rect.top <= viewH * 0.96) {
              gsap.fromTo(
                el,
                { y: yOffset, opacity: 0 },
                {
                  y: 0,
                  opacity: 1,
                  duration: 0.45,
                  delay: Math.min(idx * 0.04, 0.2),
                  ease: EASINGS.heavyOut,
                  clearProps: 'transform,opacity',
                }
              );
            } else {
              gsap.set(el, { y: yOffset, opacity: 0 });
              pending.add(el);
            }
          });

          if (pending.size === 0) return;

          const io = new IntersectionObserver(
            (entries) => {
              const visible = entries
                .filter((e) => e.isIntersecting)
                .map((e) => e.target as HTMLElement);
              if (visible.length === 0) return;
              visible.forEach((el) => {
                io.unobserve(el);
                pending.delete(el);
              });
              gsap.to(visible, {
                y: 0,
                opacity: 1,
                duration: 0.45,
                stagger: 0.05,
                ease: EASINGS.heavyOut,
                clearProps: 'transform,opacity',
              });
            },
            { rootMargin: '0px 0px -4% 0px', threshold: 0.01 }
          );

          pending.forEach((el) => io.observe(el));
          observers.push(io);
        };

        // 3) Numbered biography items
        revealGroup(root.querySelectorAll<HTMLElement>('.about-bio-item'), 18);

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

        revealGroup(root.querySelectorAll<HTMLElement>('.about-exp-item'), 18);

        // 5) Staggered Education & Tech Stack reveals (instant when in viewport)
        revealGroup(root.querySelectorAll<HTMLElement>('.about-edu-item'), 16);
        revealGroup(root.querySelectorAll<HTMLElement>('.about-skill-group'), 16);

        return () => {
          observers.forEach((io) => io.disconnect());
        };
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
