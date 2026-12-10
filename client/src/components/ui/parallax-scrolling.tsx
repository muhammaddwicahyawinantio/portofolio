import { useRef, type ReactNode } from 'react';
import { useGSAP } from '@gsap/react';
import { gsap } from '../../lib/motion.js';
import { useReducedMotion } from '../../lib/reducedMotion.js';

export interface ParallaxLayerItem {
  layer: '1' | '2' | '3' | '4';
  yPercent: number;
  imageUrl?: string;
  alt?: string;
  label?: string;
}

export interface ParallaxComponentProps {
  title?: string;
  eyebrow?: string;
  images?: string[];
  className?: string;
  children?: ReactNode;
}

const LAYER_SPEEDS: Array<{ layer: '1' | '2' | '3' | '4'; yPercent: number }> = [
  { layer: '1', yPercent: 70 },
  { layer: '2', yPercent: 55 },
  { layer: '3', yPercent: 40 },
  { layer: '4', yPercent: 10 },
];

function MonochromeLayerVisual({
  layer,
  imageUrl,
  alt,
}: {
  layer: string;
  imageUrl?: string;
  alt?: string;
}) {
  if (imageUrl) {
    return (
      <img
        src={imageUrl}
        loading="eager"
        width={800}
        alt={alt || ''}
        className="w-full h-full object-cover grayscale opacity-35"
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className="w-full h-full flex items-center justify-center border border-dark-outline/40 bg-ink-soft/40"
    >
      <span className="type-mono-sm uppercase tracking-widest text-gray-500">
        LAYER 0{layer}
      </span>
    </div>
  );
}

export function ParallaxComponent({
  title = 'Parallax',
  eyebrow = '01—02 / DEPTH TRANSITION',
  images = [],
  className = '',
  children,
}: ParallaxComponentProps) {
  const parallaxRef = useRef<HTMLDivElement | null>(null);
  const reducedMotion = useReducedMotion();

  useGSAP(
    () => {
      const container = parallaxRef.current;
      const triggerElement = container?.querySelector<HTMLElement>('[data-parallax-layers]');
      if (!container || !triggerElement || reducedMotion) return undefined;

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: triggerElement,
          start: '0% 100%',
          end: '100% 0%',
          scrub: 0,
        },
      });

      LAYER_SPEEDS.forEach((layerObj, idx) => {
        const targets = triggerElement.querySelectorAll(`[data-parallax-layer="${layerObj.layer}"]`);
        if (targets.length === 0) return;
        tl.to(
          targets,
          {
            yPercent: layerObj.yPercent,
            ease: 'none',
          },
          idx === 0 ? undefined : '<'
        );
      });

      return undefined;
    },
    { scope: parallaxRef, dependencies: [reducedMotion] }
  );

  return (
    <div ref={parallaxRef} className={`dark-surface relative bg-ink text-bg overflow-hidden ${className}`}>
      <section className="relative min-h-[65vh] sm:min-h-[75vh] w-full flex flex-col justify-between px-page-margin-mobile lg:px-page-margin py-gutter-xl border-b border-dark-outline">
        <div className="relative z-30 flex items-center justify-between border-b border-dark-outline pb-4">
          <span className="type-mono-sm uppercase tracking-widest text-gray-500">{eyebrow}</span>
          <span className="type-mono-sm uppercase text-gray-500">GSAP · LENIS</span>
        </div>

        <div
          data-parallax-layers
          className="relative flex-1 my-gutter-md min-h-[360px] sm:min-h-[440px] flex items-center justify-center overflow-hidden"
        >
          {/* Layer 1: Deepest background frame */}
          <div
            data-parallax-layer="1"
            className="absolute inset-x-[8%] top-[6%] h-[72%] z-0 overflow-hidden rounded border border-dark-outline will-change-transform"
          >
            <MonochromeLayerVisual layer="1" imageUrl={images[0]} alt="Parallax depth layer 1" />
          </div>

          {/* Layer 2: Mid-back frame */}
          <div
            data-parallax-layer="2"
            className="absolute left-[14%] right-[24%] top-[14%] h-[64%] z-10 overflow-hidden rounded border border-dark-outline will-change-transform"
          >
            <MonochromeLayerVisual layer="2" imageUrl={images[1]} alt="Parallax depth layer 2" />
          </div>

          {/* Layer 3: Center Display Title */}
          <div
            data-parallax-layer="3"
            className="relative z-20 flex flex-col items-center text-center pointer-events-none select-none will-change-transform"
          >
            <h2 className="font-display text-6xl sm:text-8xl lg:text-9xl font-extrabold uppercase tracking-tight text-bg">
              {title}
            </h2>
          </div>

          {/* Layer 4: Foreground frame */}
          <div
            data-parallax-layer="4"
            className="absolute right-[10%] bottom-[8%] w-[42%] sm:w-[32%] h-[42%] z-30 overflow-hidden rounded border border-dark-outline bg-ink will-change-transform"
          >
            <MonochromeLayerVisual layer="4" imageUrl={images[2]} alt="Parallax depth layer 4" />
          </div>
        </div>

        {children && <div className="relative z-30 pt-4">{children}</div>}
      </section>
    </div>
  );
}

export { ParallaxComponent as ParallaxScrolling };
