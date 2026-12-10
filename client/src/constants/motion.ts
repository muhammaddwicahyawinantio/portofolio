/**
 * Centralized motion constants for Awwwards-level Swiss Monochrome choreography.
 * Zero magic numbers scattered across components or hooks.
 */

export const BREAKPOINTS = Object.freeze({
  mobileMax: 767,
  tabletMin: 768,
  tabletMax: 1023,
  desktopMin: 1024,
});

export const MEDIA_QUERIES = Object.freeze({
  desktop: '(min-width: 1024px)',
  tablet: '(min-width: 768px) and (max-width: 1023px)',
  mobile: '(max-width: 767px)',
  motionOk: '(prefers-reduced-motion: no-preference)',
  reducedMotion: '(prefers-reduced-motion: reduce)',
});

export const EASINGS = Object.freeze({
  scrub: 'none',
  reveal: 'expo.out',
  heavyOut: 'power3.out',
  heavyInOut: 'power3.inOut',
  ui: 'power2.out',
});

export const DURATIONS = Object.freeze({
  fast: 0.4,
  base: 0.8,
  slow: 1.2,
  transitionWipe: 0.36,
  navbarReveal: 0.5,
  coverflowShift: 0.9,
  titleMaskSwap: 0.55,
  counterRoll: 0.5,
  cardReveal: 0.75,
});

export const STAGGERS = Object.freeze({
  tight: 0.05,
  base: 0.08,
  heroExit: 0.09,
  navbarItems: 0.06,
  serviceCards: 0.09,
});

export const LENIS_CONFIG = Object.freeze({
  lerp: 0.075,
  wheelMultiplier: 0.9,
  touchMultiplier: 1.4,
  msMultiplier: 1000,
});

export const MACBOOK_INTRO = Object.freeze({
  minHardwareCores: 2,
  lidClosedAngle: (Math.PI / 2) * 0.985,
  lidOpenAngle: -0.21,
  lidOpenDuration: 2.4,
  lidOpenDelay: 0.4,
  crossfadeStart: 0.92,
});

export const HERO_EXIT = Object.freeze({
  scrollDistance: '+=70%',
  scrub: 0.6,
  headlineY: -72,
  subtitleY: -48,
  ctaY: -32,
  metaY: -24,
  pointerEventsCutoff: 0.12,
});

export const LATEST_WORKS_MOTION = Object.freeze({
  maxProjects: 5,
  pinDistanceDesktop: '+=350%',
  pinDistanceTablet: '+=250%',
  scrub: 0.6,
  anticipatePin: 1,
  perspectivePx: 1400,
  desktop: Object.freeze({
    rotateYDeg: 42,
    translateZPx: 220,
    xFactor: 0.58,
    scaleDrop: 0.12,
    sideOpacityDrop: 0.45,
    baseZIndex: 10,
  }),
  tablet: Object.freeze({
    rotateYDeg: 28,
    translateZPx: 160,
    xFactor: 0.54,
    scaleDrop: 0.12,
    sideOpacityDrop: 0.42,
    baseZIndex: 10,
  }),
  mobile: Object.freeze({
    rotateYDeg: 18,
    translateZPx: 90,
    xFactor: 0.78,
    scaleDrop: 0.1,
    sideOpacityDrop: 0.5,
    baseZIndex: 10,
  }),
  entryYOffsetPx: 110,
  entryZOffsetPx: -340,
  headerRightSlideXPx: 32,
  titleShiftXPx: 24,
  dragDistanceThresholdPx: 44,
  dragVelocityThreshold: 0.35,
});

export const ABOUT_MOTION = Object.freeze({
  servicesTriggerStart: 'top 80%',
  profileTriggerStart: 'top 76%',
  navbarTriggerStart: 'top 72%',
  serviceEntryYPx: 28,
  portraitParallaxPercent: 8,
  headlineStagger: 0.12,
});

export const CREATIVE_MOTION = Object.freeze({
  triggerStart: 'top 82%',
  entryYPx: 32,
  stagger: 0.12,
});

/**
 * Legacy MOTION alias preserved for existing pages (/about, PageTransition).
 */
export const MOTION = Object.freeze({
  ease: EASINGS.reveal,
  uiEase: EASINGS.ui,
  durationFast: DURATIONS.fast,
  durationBase: DURATIONS.base,
  durationSlow: DURATIONS.slow,
  stagger: STAGGERS.navbarItems,
  transitionWipe: DURATIONS.transitionWipe,
});
