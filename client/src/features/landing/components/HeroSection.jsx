import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { gsap, ScrollTrigger } from '../../../lib/motion.js';
import { useReducedMotion } from '../../../lib/reducedMotion.js';
import { HeroFallbackPoster } from './HeroFallbackPoster.jsx';

const MacBookScene = lazy(() => import('./MacBookScene.jsx'));

function detectWebGLSupport() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'));
  } catch {
    return false;
  }
}

export function HeroSection({ profile }) {
  const sectionRef = useRef(null);
  const textTopRef = useRef(null);
  const textBottomRef = useRef(null);
  const bottomBarRef = useRef(null);
  const scrollProgressRef = useRef(0);
  const pointerRef = useRef({ x: 0, y: 0 });

  const reducedMotion = useReducedMotion();
  const [isVisible, setIsVisible] = useState(true);
  const [canUse3D] = useState(() => {
    if (typeof window === 'undefined') return false;
    const isSmallScreen = window.innerWidth < 768;
    const lowCores = typeof navigator !== 'undefined' && navigator.hardwareConcurrency <= 2;
    return !isSmallScreen && !lowCores && detectWebGLSupport();
  });

  const enable3D = canUse3D && !reducedMotion;

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return undefined;

    const observer = new IntersectionObserver(
      ([entry]) => setIsVisible(entry.isIntersecting),
      { rootMargin: '200px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || !enable3D) return undefined;

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: section,
        start: 'top top',
        end: '+=135%',
        pin: true,
        scrub: 0.6,
        onUpdate: (self) => {
          scrollProgressRef.current = self.progress;
          const fade = Math.max(0, 1 - self.progress * 2.2);
          if (textTopRef.current) {
            textTopRef.current.style.opacity = String(fade);
            textTopRef.current.style.transform = `translate3d(0, ${-self.progress * 48}px, 0)`;
          }
          if (textBottomRef.current) {
            textBottomRef.current.style.opacity = String(fade);
            textBottomRef.current.style.transform = `translate3d(0, ${self.progress * 48}px, 0)`;
          }
          if (bottomBarRef.current) {
            bottomBarRef.current.style.opacity = String(fade);
          }
        },
      });
    }, sectionRef);

    return () => {
      scrollProgressRef.current = 0;
      ctx.revert();
    };
  }, [enable3D]);

  function handlePointerMove(event) {
    if (!enable3D) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((event.clientY - rect.top) / rect.height) * 2 - 1;
    pointerRef.current = { x: nx, y: ny };
  }

  return (
    <section
      ref={sectionRef}
      onPointerMove={handlePointerMove}
      aria-label="Hero"
      className="relative min-h-[calc(100vh-5rem)] flex flex-col justify-between bg-bg px-page-margin-mobile lg:px-page-margin pt-gutter-md pb-gutter-lg overflow-hidden border-b border-line"
    >
      {/* Top Subheadline Row */}
      <div className="relative z-30 flex items-center justify-between border-b border-line pb-gutter-sm">
        <span className="type-mono-sm uppercase text-gray-700">
          {profile.headline || 'FULL STACK DEVELOPER'}
        </span>
        <span className="type-mono-sm uppercase text-gray-700">
          {(profile.location || 'BANJARMASIN, ID').toUpperCase()} · (2026)
        </span>
      </div>

      {/* Centerpiece: Split Display Headline + 3D MacBook Pro */}
      <div className="relative flex-1 flex flex-col items-center justify-center my-gutter-sm min-h-[420px] lg:min-h-[540px]">
        <div
          ref={textTopRef}
          className="relative z-10 w-full flex justify-center pointer-events-none select-none -mb-8 sm:-mb-16 lg:-mb-32 will-change-transform"
        >
          <h1
            aria-label="M. Dwi Cahya Winantio"
            className="type-display-xl uppercase text-ink text-center whitespace-nowrap"
          >
            M. DWI CAHYA
          </h1>
        </div>

        <div className="relative z-20 w-full max-w-3xl h-[280px] sm:h-[360px] lg:h-[440px] flex items-center justify-center">
          {enable3D ? (
            <Suspense fallback={<HeroFallbackPoster />}>
              <MacBookScene
                scrollProgressRef={scrollProgressRef}
                pointerRef={pointerRef}
                isVisible={isVisible}
              />
            </Suspense>
          ) : (
            <HeroFallbackPoster />
          )}
        </div>

        <div
          ref={textBottomRef}
          className="relative z-30 w-full flex justify-center pointer-events-none select-none -mt-6 sm:-mt-14 lg:-mt-28 will-change-transform"
        >
          <span
            aria-hidden="true"
            className="type-display-xl uppercase text-ink text-center whitespace-nowrap"
          >
            WINANTIO
          </span>
        </div>
      </div>

      {/* Bottom Editorial Bar */}
      <div
        ref={bottomBarRef}
        className="relative z-30 grid grid-cols-1 lg:grid-cols-12 gap-gutter-md items-end pt-gutter-sm border-t border-line"
      >
        <div className="lg:col-span-6 flex flex-col gap-gutter-xs">
          <p className="text-lg text-gray-700 max-w-[440px]">
            {profile.subheadline}
          </p>
          <span className="type-mono-sm uppercase text-gray-700">
            {profile.availabilityLabel || 'Available for freelance — 2026'}
          </span>
        </div>

        <div className="lg:col-span-6 flex lg:justify-end items-end">
          <a
            href="#statement"
            className="group inline-flex flex-col items-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-4"
          >
            <span className="type-mono-sm uppercase text-ink group-hover:bg-ink group-hover:text-bg px-2 py-0.5 rounded-full transition-colors duration-150">
              SCROLL ↓
            </span>
            <span aria-hidden="true" className="w-px h-8 bg-ink" />
          </a>
        </div>
      </div>
    </section>
  );
}
