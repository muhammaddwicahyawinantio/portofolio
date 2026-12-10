import { useCallback, useEffect, useState, type KeyboardEvent, type MutableRefObject, type RefObject } from 'react';
import { gsap, Observer, useGSAP } from '../../../../lib/gsap.js';
import {
  BREAKPOINTS,
  DURATIONS,
  EASINGS,
  LATEST_WORKS_MOTION,
} from '../../../../constants/motion.js';

export interface UseCoverflowOptions {
  total: number;
  reducedMotion: boolean;
  stageRef: RefObject<HTMLDivElement | null>;
  cardRefs: MutableRefObject<(HTMLElement | null)[]>;
}

function getViewportProfile() {
  if (typeof window === 'undefined') return LATEST_WORKS_MOTION.desktop;
  const w = window.innerWidth;
  if (w < BREAKPOINTS.tabletMin) return LATEST_WORKS_MOTION.mobile;
  if (w <= BREAKPOINTS.tabletMax) return LATEST_WORKS_MOTION.tablet;
  return LATEST_WORKS_MOTION.desktop;
}

/**
 * Manages clamped 01–05 active card state, 3D coverflow transforms (`gsap.to` 0.9s `power3.out`),
 * horizontal pointer/touch swipe via GSAP `Observer` (without hijacking vertical scroll),
 * and keyboard arrow navigation.
 */
export function useCoverflow({
  total,
  reducedMotion,
  stageRef,
  cardRefs,
}: UseCoverflowOptions) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [resizeTick, setResizeTick] = useState(0);
  const maxIndex = Math.max(0, total - 1);
  const clampedActive = Math.max(0, Math.min(activeIndex, maxIndex));

  const goTo = useCallback(
    (targetIndex: number) => {
      setActiveIndex(Math.max(0, Math.min(targetIndex, Math.max(0, total - 1))));
    },
    [total]
  );

  const goPrev = useCallback(() => {
    setActiveIndex((prev) => Math.max(0, prev - 1));
  }, []);

  const goNext = useCallback(() => {
    setActiveIndex((prev) => Math.min(Math.max(0, total - 1), prev + 1));
  }, [total]);

  const handleKeyDown = useCallback(
    (event: KeyboardEvent<HTMLElement>) => {
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        goPrev();
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        goNext();
      }
    },
    [goPrev, goNext]
  );

  useEffect(() => {
    if (typeof window === 'undefined' || reducedMotion) return undefined;
    let frame = 0;
    const onResize = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        setResizeTick((prev) => prev + 1);
      });
    };
    window.addEventListener('resize', onResize, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', onResize);
    };
  }, [reducedMotion]);

  // Animate all cards into their 3D Coverflow positions whenever activeIndex or viewport changes
  useGSAP(
    () => {
      if (reducedMotion) {
        cardRefs.current.forEach((card) => {
          if (!card) return;
          gsap.set(card, {
            clearProps: 'transform,opacity,zIndex,pointerEvents',
          });
        });
        return;
      }

      const profile = getViewportProfile();

      cardRefs.current.forEach((card, index) => {
        if (!card) return;
        const d = index - clampedActive;
        const absD = Math.abs(d);
        const cardWidth = card.offsetWidth || 360;

        const rotateY = -d * profile.rotateYDeg;
        const z = -absD * profile.translateZPx;
        const x = d * profile.xFactor * cardWidth;
        const scale = Math.max(0.65, 1 - absD * profile.scaleDrop);
        const opacity = absD <= 1 ? 1 - absD * profile.sideOpacityDrop : 0;
        const zIndex = profile.baseZIndex - absD;

        card.style.zIndex = String(zIndex);
        card.style.pointerEvents = absD <= 1 ? 'auto' : 'none';

        gsap.to(card, {
          x,
          z,
           rotationY: rotateY,
          scale,
          opacity,
          duration: DURATIONS.coverflowShift,
          ease: EASINGS.heavyOut,
          overwrite: 'auto',
        });
      });
    },
    { scope: stageRef, dependencies: [clampedActive, total, reducedMotion, resizeTick] }
  );

  // Horizontal drag / touch swipe via GSAP Observer (`lockAxis: true`, never blocks vertical scroll)
  useGSAP(
    () => {
      const stage = stageRef.current;
      if (!stage || reducedMotion) return undefined;

      let accumX = 0;
      let accumY = 0;
      let swipedThisGesture = false;

      const observer = Observer.create({
        target: stage,
        type: 'pointer,touch',
        lockAxis: true,
        dragMinimum: 8,
        preventDefault: false,
        onPress: () => {
          accumX = 0;
          accumY = 0;
          swipedThisGesture = false;
        },
        onChange: (self) => {
          if (swipedThisGesture) return;
          accumX += self.deltaX;
          accumY += self.deltaY;

          // Strictly ignore vertical scroll gestures
          if (Math.abs(accumY) > Math.abs(accumX)) return;

          if (Math.abs(accumX) >= LATEST_WORKS_MOTION.dragDistanceThresholdPx) {
            swipedThisGesture = true;
            if (accumX < 0) {
              goNext();
            } else {
              goPrev();
            }
          }
        },
        onRelease: (self) => {
          if (swipedThisGesture) return;
          if (Math.abs(accumY) > Math.abs(accumX)) return;

          if (Math.abs(self.velocityX) > LATEST_WORKS_MOTION.dragVelocityThreshold * 1000) {
            if (self.velocityX < 0) {
              goNext();
            } else {
              goPrev();
            }
          }
        },
      });

      return () => {
        observer.kill();
      };
    },
    { scope: stageRef, dependencies: [reducedMotion, goNext, goPrev] }
  );

  return {
    activeIndex: clampedActive,
    canGoPrev: clampedActive > 0,
    canGoNext: clampedActive < maxIndex,
    goTo,
    goPrev,
    goNext,
    handleKeyDown,
  };
}
