import type { RefObject } from 'react';
import { gsap, useGSAP } from '../lib/gsap.js';
import { DURATIONS, EASINGS, STAGGERS } from '../constants/motion.js';

export interface UseNavbarRevealOptions {
  headerRef: RefObject<HTMLElement | null>;
  isHome: boolean;
  visible: boolean;
  reducedMotion: boolean;
}

/**
 * Animates the global Navbar down from `yPercent: -100 -> 0` (~0.8s `power3.out`)
 * with staggered menu items once the user reaches the About profile block on `/`,
 * and hides it cleanly (`yPercent: -100`) whenever scrolling back above that threshold.
 */
export function useNavbarReveal({
  headerRef,
  isHome,
  visible,
  reducedMotion,
}: UseNavbarRevealOptions) {
  useGSAP(
    () => {
      const header = headerRef.current;
      if (!header) return;

      const navItems = header.querySelectorAll<HTMLElement>('[data-nav-item]');

      if (!isHome) {
        gsap.set(header, { yPercent: 0, autoAlpha: 1, clearProps: 'transform' });
        gsap.set(navItems, { autoAlpha: 1, y: 0, clearProps: 'transform,opacity' });
        return;
      }

      if (reducedMotion) {
        gsap.set(header, {
          yPercent: visible ? 0 : -100,
          autoAlpha: visible ? 1 : 0,
        });
        gsap.set(navItems, { autoAlpha: 1, y: 0 });
        return;
      }

      if (visible) {
        gsap.to(header, {
          yPercent: 0,
          autoAlpha: 1,
          duration: DURATIONS.navbarReveal,
          ease: EASINGS.heavyOut,
          overwrite: 'auto',
        });

        gsap.fromTo(
          navItems,
          { autoAlpha: 0, y: -10 },
          {
            autoAlpha: 1,
            y: 0,
            duration: DURATIONS.fast,
            stagger: STAGGERS.navbarItems,
            ease: EASINGS.heavyOut,
            delay: 0.14,
            overwrite: 'auto',
          }
        );
      } else {
        gsap.to(header, {
          yPercent: -100,
          autoAlpha: 0,
          duration: DURATIONS.fast,
          ease: EASINGS.heavyInOut,
          overwrite: 'auto',
        });
      }
    },
    { scope: headerRef, dependencies: [isHome, visible, reducedMotion] }
  );
}
