import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { prefersReducedMotion } from './reducedMotion.js';

if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
  gsap.registerPlugin(ScrollTrigger);
}

export const MOTION = Object.freeze({
  ease: 'expo.out',
  uiEase: 'power2.out',
  durationFast: 0.4,
  durationBase: 0.8,
  durationSlow: 1.2,
  stagger: 0.06,
  transitionWipe: 0.36,
});

let lenisInstance = null;
let rafCallback = null;

/**
 * Single Lenis <-> GSAP ScrollTrigger lifecycle manager.
 * Automatically disabled when prefers-reduced-motion is active.
 */
export function initSmoothScroll() {
  if (
    typeof window === 'undefined' ||
    typeof window.ResizeObserver === 'undefined' ||
    prefersReducedMotion() ||
    lenisInstance
  ) {
    return lenisInstance;
  }

  lenisInstance = new Lenis({
    duration: 1.1,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true,
    touchMultiplier: 1.5,
  });

  lenisInstance.on('scroll', ScrollTrigger.update);

  rafCallback = (time) => {
    lenisInstance?.raf(time * 1000);
  };

  gsap.ticker.add(rafCallback);
  gsap.ticker.lagSmoothing(0);

  return lenisInstance;
}

export function destroySmoothScroll() {
  if (rafCallback) {
    gsap.ticker.remove(rafCallback);
    rafCallback = null;
  }
  if (lenisInstance) {
    lenisInstance.destroy();
    lenisInstance = null;
  }
}

export function scrollToTop(immediate = true) {
  if (lenisInstance) {
    lenisInstance.scrollTo(0, { immediate });
  } else if (typeof window !== 'undefined') {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }
  ScrollTrigger.refresh();
}

export { gsap, ScrollTrigger };
