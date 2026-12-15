import {
  Component,
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ErrorInfo,
  type PointerEvent,
  type ReactNode,
} from 'react';
import { gsap, ScrollTrigger, useGSAP } from '../../../../lib/gsap.js';
import { useReducedMotion } from '../../../../lib/reducedMotion.js';
import { useChromeVisibility } from '../../../../app/chromeContext.js';
import { MACBOOK_INTRO } from '../../../../constants/motion.js';
import { HeroFallbackPoster } from '../../components/HeroFallbackPoster.jsx';
import { HorizonGrid } from '../../components/HorizonGrid.jsx';
import type { Profile } from '../../../../types/domain.ts';

const MacBookScene = lazy(() => import('../../components/MacBookScene.jsx'));

class SceneErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Gracefully degrade to static poster without polluting console
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

function detectWebGLSupport(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'));
  } catch {
    return false;
  }
}

export function MacbookIntro({ profile: _profile }: { profile?: Profile }) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const horizonRef = useRef<HTMLDivElement | null>(null);
  const vignetteRef = useRef<HTMLDivElement | null>(null);
  const uiRef = useRef<HTMLDivElement | null>(null);

  const scrollProgressRef = useRef(0);
  const pointerRef = useRef({ x: 0, y: 0 });
  const chromeShownRef = useRef(false);
  const gridPausedRef = useRef(false);
  const { setChromeVisible } = useChromeVisibility();

  const reducedMotion = useReducedMotion();
  const [isVisible, setIsVisible] = useState(true);
  const [isGridPaused, setIsGridPaused] = useState(false);
  const [isFinePointer] = useState(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
    return window.matchMedia('(pointer: fine)').matches;
  });

  const [canUse3D] = useState(() => {
    if (typeof window === 'undefined') return false;
    const lowCores =
      typeof navigator !== 'undefined' &&
      navigator.hardwareConcurrency <= MACBOOK_INTRO.minHardwareCores;
    return !lowCores && detectWebGLSupport();
  });

  const enable3D = canUse3D && !reducedMotion;

  const handleDampedProgress = useCallback(
    (rawProg: number) => {
      const prog = typeof window !== 'undefined' && window.scrollY <= 4 ? 0 : rawProg;
      const stage = stageRef.current;
      if (stage) {
        if (prog <= 0.94) {
          stage.style.opacity = '1';
          stage.style.pointerEvents = '';
          stage.style.visibility = 'visible';
        } else {
          const t = Math.min(1, Math.max(0, (prog - 0.94) / 0.055));
          const ease = t * t * (3 - 2 * t);
          stage.style.opacity = String(1 - ease);
          stage.style.pointerEvents = prog > 0.96 ? 'none' : '';
          stage.style.visibility = prog >= 0.995 ? 'hidden' : 'visible';
        }
      }

      const horizon = horizonRef.current;
      if (horizon) {
        const gt = Math.min(1, Math.max(0, (prog - 0.2) / 0.42));
        const gridEase = gt * gt * (3 - 2 * gt);
        horizon.style.opacity = String(1 - gridEase);
      }

      const shouldPauseGrid = prog >= 0.62;
      if (shouldPauseGrid !== gridPausedRef.current) {
        gridPausedRef.current = shouldPauseGrid;
        setIsGridPaused(shouldPauseGrid);
      }

      const shouldShowChrome = prog >= 0.94;
      if (shouldShowChrome !== chromeShownRef.current) {
        chromeShownRef.current = shouldShowChrome;
        setChromeVisible(shouldShowChrome);
      }
    },
    [setChromeVisible]
  );

  useEffect(() => {
    if (!enable3D || typeof window === 'undefined') return;
    if (window.scrollY < window.innerHeight) {
      chromeShownRef.current = false;
      setChromeVisible(false);
    }
  }, [enable3D, setChromeVisible]);

  useEffect(() => {
    const el = stageRef.current || sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return undefined;

    const observer = new IntersectionObserver(
      ([entry]) => setIsVisible(Boolean(entry?.isIntersecting)),
      { rootMargin: '120px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useGSAP(
    () => {
      const section = sectionRef.current;
      const ui = uiRef.current;
      if (!section || !enable3D) return undefined;

      // Scroll progress 0 -> 1 across the 500svh / 420svh sticky wrapper
      ScrollTrigger.create({
        trigger: section,
        start: 'top top',
        end: 'bottom bottom',
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          const maxScroll = Math.max(0, section.offsetHeight - window.innerHeight);
          const safeProg =
            maxScroll <= 0 || window.scrollY <= 4 ? 0 : self.progress;
          scrollProgressRef.current = safeProg;
          const shouldShowChrome = safeProg >= 0.94;
          if (shouldShowChrome !== chromeShownRef.current) {
            chromeShownRef.current = shouldShowChrome;
            setChromeVisible(shouldShowChrome);
          }
        },
      });

      // Staggered intro entrance for overlay typography after lid opens
      const items = section.querySelectorAll<HTMLElement>('[data-macbook-in]');
      if (items.length > 0) {
        gsap.set(items, { y: 40, opacity: 0 });
        gsap.to(items, {
          y: 0,
          opacity: 1,
          duration: 1.1,
          ease: 'power3.out',
          stagger: 0.12,
          delay: 1.0,
        });
      }

      // Overlay UI fades out within the first 80% of viewport scroll
      if (ui) {
        gsap.to(ui, {
          opacity: 0,
          ease: 'none',
          scrollTrigger: {
            trigger: section,
            start: 'top top',
            end: () => `+=${window.innerHeight * 0.8}`,
            scrub: true,
            invalidateOnRefresh: true,
          },
        });
      }

      return () => {
        scrollProgressRef.current = 0;
      };
    },
    { scope: sectionRef, dependencies: [enable3D] }
  );

  function handlePointerMove(event: PointerEvent<HTMLElement>) {
    if (!enable3D || !isFinePointer) return;
    pointerRef.current.x = event.clientX / window.innerWidth - 0.5;
    pointerRef.current.y = event.clientY / window.innerHeight - 0.5;
  }

  if (!enable3D) {
    return (
      <section
        id="macbook-hero"
        ref={sectionRef}
        aria-label="MacBook Workspace Intro"
        className="relative w-full bg-[#070707] text-[#ececec] border-b border-dark-outline py-gutter-xl px-page-margin-mobile lg:px-page-margin flex items-center justify-center"
      >
        <div className="w-full max-w-4xl">
          <HeroFallbackPoster />
        </div>
      </section>
    );
  }

  return (
    <section
      id="macbook-hero"
      ref={sectionRef}
      onPointerMove={handlePointerMove}
      aria-label="MacBook Workspace Intro"
      className="dark-surface relative z-10 h-[420svh] md:h-[500svh] w-full bg-transparent pointer-events-none"
    >
      <div
        ref={stageRef}
        className="sticky top-0 h-[100dvh] md:h-[100svh] w-full overflow-hidden bg-[#0D0D0D] pointer-events-auto"
      >
        <HorizonGrid
          containerRef={horizonRef}
          pointerRef={pointerRef}
          isVisible={isVisible}
          isPaused={isGridPaused}
        />

        <div className="relative z-[1] h-full w-full">
          <SceneErrorBoundary fallback={<HeroFallbackPoster />}>
            <Suspense fallback={<div aria-hidden="true" className="h-full w-full bg-[#0D0D0D]" />}>
              <MacBookScene
                scrollProgressRef={scrollProgressRef}
                pointerRef={pointerRef}
                vignetteRef={vignetteRef}
                onDampedProgress={handleDampedProgress}
                isVisible={isVisible}
              />
            </Suspense>
          </SceneErrorBoundary>
        </div>

        {/* Radial vignette fading out during zoom (p = 0.3 -> 0.62) */}
        <div
          ref={vignetteRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10"
          style={{
            background:
              'radial-gradient(ellipse at 50% 42%, transparent 40%, rgba(0, 0, 0, 0.6) 100%)',
          }}
        />

        {/* Hero Overlay UI (enters staggered, fades out within first 80vh) */}
        <div
          ref={uiRef}
          className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between p-6 sm:p-10 text-[#ececec]"
          style={{ padding: 'clamp(20px, 3vw, 44px)' }}
        >
          <div className="flex items-start justify-between gap-8">
            <span
              data-macbook-in
              className="inline-flex items-center gap-2.5 font-display text-lg font-bold tracking-tight"
            >
              <img
                src="/logo.webp"
                alt=""
                width={28}
                height={28}
                className="h-7 w-7 rounded-full object-cover border border-white/20"
              />
              <span>Dwi Script</span>
            </span>
            <div data-macbook-in className="hidden sm:block text-right text-xs md:text-sm opacity-60">
              <div>Full stack developer</div>
              <div>Available for freelance</div>
            </div>
          </div>

          <div className="flex items-end justify-between gap-8">
            <h2
              data-macbook-in
              className="font-display text-[clamp(2rem,4.6vw,4.6rem)] font-bold leading-[0.95] tracking-tight"
            >
              Motion design
              <br />
              Modern websites
            </h2>

            <div
              data-macbook-in
              className="flex items-center gap-3 type-mono-sm uppercase tracking-wider opacity-80 whitespace-nowrap"
            >
              <span
                aria-hidden="true"
                className="block w-px h-11 bg-gradient-to-b from-white to-transparent animate-pulse"
              />
              <span>Scroll to See</span>
            </div>
          </div>
        </div>

      </div>
    </section>
  );
}
