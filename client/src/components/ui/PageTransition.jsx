import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { gsap, MOTION, scrollToTop } from '../../lib/motion.js';
import { useReducedMotion } from '../../lib/reducedMotion.js';

/**
 * Monochrome wipe overlay on route changes.
 * Animates only transform (scaleY) and opacity; skips when reduced-motion is enabled.
 */
export function PageTransition() {
  const { pathname } = useLocation();
  const reducedMotion = useReducedMotion();
  const overlayRef = useRef(null);
  const isFirstRender = useRef(true);

  useEffect(() => {
    scrollToTop(true);

    if (isFirstRender.current) {
      isFirstRender.current = false;
      return undefined;
    }

    const overlay = overlayRef.current;
    if (reducedMotion || !overlay) {
      return undefined;
    }

    const ctx = gsap.context(() => {
      gsap.fromTo(
        overlay,
        { scaleY: 1, opacity: 1, transformOrigin: 'top center' },
        {
          scaleY: 0,
          opacity: 1,
          duration: MOTION.transitionWipe,
          ease: MOTION.ease,
          clearProps: 'transform',
        }
      );
    }, overlayRef);

    return () => ctx.revert();
  }, [pathname, reducedMotion]);

  return (
    <div
      ref={overlayRef}
      aria-hidden="true"
      className="fixed inset-0 z-50 bg-ink pointer-events-none scale-y-0"
    />
  );
}
