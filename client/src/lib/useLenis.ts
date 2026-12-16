import { useEffect } from 'react';
import Lenis from 'lenis';
import { gsap, ScrollTrigger, scheduleFontReadyRefresh } from './gsap.js';
import { LENIS_CONFIG } from '../constants/motion.js';
import { prefersReducedMotion } from './reducedMotion.js';

let lenisInstance: Lenis | null = null;
let tickerCallback: ((time: number) => void) | null = null;
let nativeScrollBound = false;

function isCoarseTouchDevice(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: coarse)').matches
  );
}

export function getLenisInstance(): Lenis | null {
  return lenisInstance;
}

export function initSmoothScroll(): Lenis | null {
  if (
    typeof window === 'undefined' ||
    typeof window.ResizeObserver === 'undefined' ||
    prefersReducedMotion()
  ) {
    return null;
  }

  // On touch/coarse-pointer mobile devices, preserve native hardware-accelerated scroll
  // and keep GSAP ScrollTrigger synced via passive scroll listener.
  if (isCoarseTouchDevice()) {
    if (!nativeScrollBound) {
      window.addEventListener('scroll', ScrollTrigger.update, { passive: true });
      nativeScrollBound = true;
      scheduleFontReadyRefresh();
    }
    return null;
  }

  if (lenisInstance) {
    return lenisInstance;
  }

  const instance = new Lenis({
    lerp: LENIS_CONFIG.lerp,
    wheelMultiplier: LENIS_CONFIG.wheelMultiplier,
    smoothWheel: true,
    touchMultiplier: LENIS_CONFIG.touchMultiplier,
  });

  instance.on('scroll', ScrollTrigger.update);

  tickerCallback = (time: number) => {
    instance.raf(time * LENIS_CONFIG.msMultiplier);
  };

  gsap.ticker.add(tickerCallback);
  gsap.ticker.lagSmoothing(0);

  lenisInstance = instance;
  scheduleFontReadyRefresh();

  return instance;
}

export function destroySmoothScroll(): void {
  if (nativeScrollBound && typeof window !== 'undefined') {
    window.removeEventListener('scroll', ScrollTrigger.update);
    nativeScrollBound = false;
  }
  if (tickerCallback) {
    gsap.ticker.remove(tickerCallback);
    tickerCallback = null;
  }
  if (lenisInstance) {
    lenisInstance.destroy();
    lenisInstance = null;
  }
}

export function setSmoothScrollPaused(paused: boolean): void {
  if (!lenisInstance) return;
  if (paused) {
    lenisInstance.stop();
  } else {
    lenisInstance.start();
  }
}

export function scrollToTop(immediate = false): void {
  if (lenisInstance) {
    lenisInstance.scrollTo(0, { immediate });
  } else if (typeof window !== 'undefined') {
    window.scrollTo({ top: 0, behavior: immediate ? 'auto' : 'smooth' });
  }
  if (immediate) {
    ScrollTrigger.refresh();
  }
}

export function scrollToTarget(target: string | HTMLElement | number, immediate = false): void {
  if (lenisInstance) {
    lenisInstance.scrollTo(target, { immediate });
    return;
  }
  if (typeof window === 'undefined') return;
  if (typeof target === 'number') {
    window.scrollTo({ top: target, behavior: immediate ? 'auto' : 'smooth' });
  } else if (typeof target === 'string') {
    const el = document.querySelector<HTMLElement>(target);
    el?.scrollIntoView({ behavior: immediate ? 'auto' : 'smooth' });
  } else {
    target.scrollIntoView({ behavior: immediate ? 'auto' : 'smooth' });
  }
}

/**
 * React hook that manages the single Lenis smooth-scroll instance synced to GSAP's ticker,
 * pauses scrolling whenever a modal/drawer is open, and cleans up cleanly on unmount.
 */
export function useLenis(options: { paused?: boolean; disabled?: boolean } = {}) {
  const { paused = false, disabled = false } = options;

  useEffect(() => {
    if (disabled) {
      destroySmoothScroll();
      return undefined;
    }

    initSmoothScroll();
    return () => {
      destroySmoothScroll();
    };
  }, [disabled]);

  useEffect(() => {
    setSmoothScrollPaused(paused);
  }, [paused]);
}
