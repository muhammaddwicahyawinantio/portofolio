import type { RefObject } from 'react';
import { gsap, SplitText, useGSAP } from '../../lib/gsap.js';
import { DURATIONS, EASINGS, MEDIA_QUERIES } from '../../constants/motion.js';

export interface ProjectDetailAnimationRefs {
  articleRef: RefObject<HTMLElement | null>;
  progressRef: RefObject<HTMLDivElement | null>;
  titleRef: RefObject<HTMLHeadingElement | null>;
  coverFrameRef: RefObject<HTMLDivElement | null>;
  coverImgRef: RefObject<HTMLImageElement | null>;
  slug?: string;
  hasProject: boolean;
}

/**
 * Awwwards-grade choreography for `/works/:slug`:
 * 1) Fixed 2px reading progress bar scrubbed across the case study article.
 * 2) Masked SplitText line reveal on the oversized project headline + staggered hero meta.
 * 3) Clip-path reveal + subtle scrub parallax on the 16:9 hero cover.
 * 4) Staggered ScrollTrigger reveals on metadata items, narrative paragraphs, and gallery frames.
 */
export function useProjectDetailAnimations({
  articleRef,
  progressRef,
  titleRef,
  coverFrameRef,
  coverImgRef,
  slug,
  hasProject,
}: ProjectDetailAnimationRefs) {
  useGSAP(
    () => {
      const article = articleRef.current;
      if (!article || !hasProject) return undefined;

      const mm = gsap.matchMedia();

      mm.add(MEDIA_QUERIES.motionOk, () => {
        let splitInstance: SplitText | null = null;

        if (progressRef.current) {
          gsap.fromTo(
            progressRef.current,
            { scaleX: 0 },
            {
              scaleX: 1,
              ease: EASINGS.scrub,
              scrollTrigger: {
                trigger: article,
                start: 'top top',
                end: 'bottom bottom',
                scrub: true,
              },
            }
          );
        }

        if (titleRef.current) {
          try {
            splitInstance = SplitText.create(titleRef.current, {
              type: 'lines',
              mask: 'lines',
              linesClass: 'overflow-hidden',
            });
            gsap.from(splitInstance.lines, {
              yPercent: 108,
              opacity: 0.2,
              duration: DURATIONS.base,
              stagger: 0.08,
              ease: EASINGS.reveal,
            });
          } catch {
            gsap.from(titleRef.current, {
              y: 28,
              opacity: 0,
              duration: DURATIONS.base,
              ease: EASINGS.reveal,
            });
          }
        }

        const heroStagger = article.querySelectorAll<HTMLElement>('[data-detail-hero]');
        if (heroStagger.length > 0) {
          gsap.from(heroStagger, {
            y: 20,
            opacity: 0,
            duration: DURATIONS.cardReveal,
            stagger: 0.07,
            delay: 0.12,
            ease: EASINGS.heavyOut,
          });
        }

        if (coverFrameRef.current) {
          gsap.fromTo(
            coverFrameRef.current,
            { clipPath: 'inset(12% 0% 0% 0%)', opacity: 0.4 },
            {
              clipPath: 'inset(0% 0% 0% 0%)',
              opacity: 1,
              duration: DURATIONS.slow,
              ease: EASINGS.reveal,
            }
          );
        }

        if (coverImgRef.current && coverFrameRef.current) {
          gsap.fromTo(
            coverImgRef.current,
            { yPercent: -6, scale: 1.08 },
            {
              yPercent: 6,
              scale: 1.08,
              ease: EASINGS.scrub,
              scrollTrigger: {
                trigger: coverFrameRef.current,
                start: 'top bottom',
                end: 'bottom top',
                scrub: true,
              },
            }
          );
        }

        const metaRows = article.querySelectorAll<HTMLElement>('[data-detail-meta]');
        if (metaRows.length > 0) {
          gsap.from(metaRows, {
            y: 18,
            opacity: 0,
            duration: 0.65,
            stagger: 0.07,
            ease: EASINGS.heavyOut,
            scrollTrigger: {
              trigger: metaRows[0],
              start: 'top 84%',
              once: true,
            },
          });
        }

        const storyBlocks = article.querySelectorAll<HTMLElement>('[data-detail-block]');
        storyBlocks.forEach((block) => {
          gsap.from(block, {
            y: 28,
            opacity: 0,
            duration: DURATIONS.cardReveal,
            ease: EASINGS.heavyOut,
            scrollTrigger: {
              trigger: block,
              start: 'top 86%',
              once: true,
            },
          });
        });

        return () => {
          splitInstance?.revert();
        };
      });

      return () => mm.revert();
    },
    { scope: articleRef, dependencies: [slug, hasProject] }
  );
}
