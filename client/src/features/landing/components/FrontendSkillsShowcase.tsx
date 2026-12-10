import { useMemo, useRef, useState } from 'react';
import { useGSAP } from '@gsap/react';
import { gsap, ScrollTrigger } from '../../../lib/motion.js';
import { useReducedMotion } from '../../../lib/reducedMotion.js';
import { useChromeVisibility } from '../../../app/chromeContext.js';
import type { SkillItem } from '../../../types/domain.ts';

const DEFAULT_SKILL_CARDS = [
  { code: '01', name: 'React Architecture', tag: 'UI SYSTEMS' },
  { code: '02', name: 'GSAP ScrollTrigger', tag: 'CHOREOGRAPHY' },
  { code: '03', name: 'Three.js & R3F', tag: 'WEBGL 3D' },
  { code: '04', name: 'Lenis Smooth Scroll', tag: '60FPS SYNC' },
  { code: '05', name: 'Tailwind Tokens', tag: 'DESIGN SYSTEM' },
  { code: '06', name: 'CSS 3D Perspective', tag: 'GPU LAYERS' },
  { code: '07', name: 'SVG Path Motion', tag: 'VECTOR DRAW' },
  { code: '08', name: 'TanStack Query', tag: 'DATA LAYER' },
  { code: '09', name: 'Accessible DOM', tag: 'WCAG AA' },
];

const STAGES = [
  { id: 'reveal', index: '01', label: 'Scroll Reveal' },
  { id: 'slider', index: '02', label: 'Slider' },
  { id: 'carousel', index: '03', label: 'Carousel 3D' },
  { id: 'parallax', index: '04', label: 'Parallax' },
  { id: 'svg', index: '05', label: 'SVG Motion' },
];

const REVEAL_ORIGINS = [
  { x: -580, y: -360 },
  { x: 0, y: -420 },
  { x: 580, y: -360 },
  { x: -640, y: 0 },
  { x: 0, y: 380 },
  { x: 640, y: 0 },
  { x: -560, y: 360 },
  { x: 0, y: 440 },
  { x: 560, y: 360 },
];

const PARALLAX_SCATTER = [
  { x: -340, y: -150, z: 80, speed: 150, rot: -6 },
  { x: -80, y: -190, z: -120, speed: -90, rot: 4 },
  { x: 260, y: -140, z: 40, speed: 120, rot: 7 },
  { x: -380, y: 50, z: -60, speed: -140, rot: 5 },
  { x: 0, y: 10, z: 130, speed: 190, rot: -3 },
  { x: 360, y: 40, z: -80, speed: -110, rot: -5 },
  { x: -240, y: 190, z: 30, speed: 110, rot: 6 },
  { x: 90, y: 170, z: 90, speed: -160, rot: -4 },
  { x: 340, y: 180, z: -40, speed: 130, rot: 5 },
];

function clamp01(v: number) {
  return Math.max(0, Math.min(1, v));
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function VaLogoSvg({ strokeProgress = 1, fillOpacity = 1, glowOpacity = 1 }: { strokeProgress?: number; fillOpacity?: number; glowOpacity?: number }) {
  const pathLength = 340;
  const dashOffset = pathLength * (1 - clamp01(strokeProgress));

  return (
    <svg
      viewBox="0 0 280 140"
      role="img"
      aria-label="VA Vector Monogram"
      className="w-56 sm:w-72 h-auto overflow-visible"
      style={{
        filter:
          glowOpacity > 0.05
            ? `drop-shadow(0 0 ${Math.round(22 * glowOpacity)}px rgba(250, 250, 250, ${0.42 * glowOpacity}))`
            : 'none',
      }}
    >
      {/* V */}
      <path
        d="M28 24 L76 116 L124 24"
        fill="none"
        stroke="#FAFAFA"
        strokeWidth="6"
        strokeLinecap="square"
        strokeLinejoin="miter"
        strokeDasharray={pathLength}
        strokeDashoffset={dashOffset}
      />
      <polygon
        points="22,20 42,20 76,92 110,20 130,20 84,120 68,120"
        fill="#FAFAFA"
        style={{ opacity: fillOpacity }}
      />

      {/* A */}
      <path
        d="M150 116 L198 24 L246 116 M168 84 L228 84"
        fill="none"
        stroke="#FAFAFA"
        strokeWidth="6"
        strokeLinecap="square"
        strokeLinejoin="miter"
        strokeDasharray={pathLength}
        strokeDashoffset={dashOffset}
      />
      <path
        d="M190 20 H206 L252 120 H232 L220 92 H176 L164 120 H144 L190 20 Z M183 76 H213 L198 42 L183 76 Z"
        fill="#FAFAFA"
        fillRule="evenodd"
        style={{ opacity: fillOpacity }}
      />
    </svg>
  );
}

export function FrontendSkillsShowcase({ skills = [] }: { skills?: SkillItem[] }) {
  const containerRef = useRef<HTMLElement | null>(null);
  const pinnedRef = useRef<HTMLDivElement | null>(null);
  const stageFieldRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<Array<HTMLDivElement | null>>([]);
  const svgWrapRef = useRef<HTMLDivElement | null>(null);

  const reducedMotion = useReducedMotion();
  const { setChromeVisible } = useChromeVisibility();
  const [activeStageIdx, setActiveStageIdx] = useState(0);
  const [svgState, setSvgState] = useState({ stroke: 1, fill: 1, glow: 0.7 });

  const cards = useMemo(() => {
    if (skills.length >= 9) {
      return skills.slice(0, 9).map((s, idx) => ({
        code: String(idx + 1).padStart(2, '0'),
        name: s.name,
        tag: (s.category || 'FRONTEND').toUpperCase(),
      }));
    }
    if (skills.length > 0) {
      return DEFAULT_SKILL_CARDS.map((fallback, idx) => {
        const s = skills[idx];
        return s
          ? {
              code: String(idx + 1).padStart(2, '0'),
              name: s.name,
              tag: (s.category || fallback.tag).toUpperCase(),
            }
          : fallback;
      });
    }
    return DEFAULT_SKILL_CARDS;
  }, [skills]);

  useGSAP(
    () => {
      const pinned = pinnedRef.current;
      const field = stageFieldRef.current;
      if (!pinned || !field || reducedMotion) return undefined;

      const mm = gsap.matchMedia();

      mm.add('(min-width: 1024px)', () => {
        const quickRotY = gsap.quickTo(field, 'rotationY', { duration: 0.45, ease: 'power3.out' });
        const quickRotX = gsap.quickTo(field, 'rotationX', { duration: 0.45, ease: 'power3.out' });
        const quickMoveX = gsap.quickTo(field, 'x', { duration: 0.45, ease: 'power3.out' });
        const quickMoveY = gsap.quickTo(field, 'y', { duration: 0.45, ease: 'power3.out' });

        let currentStage = 0;

        function handlePointerMove(e: PointerEvent) {
          if (currentStage !== 3 || !pinned) return;
          const rect = pinned.getBoundingClientRect();
          const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
          const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
          quickRotY(nx * 9);
          quickRotX(-ny * 7);
          quickMoveX(nx * 24);
          quickMoveY(ny * 16);
        }

        pinned.addEventListener('pointermove', handlePointerMove);

        ScrollTrigger.create({
          trigger: pinned,
          start: 'top top',
          end: '+=420%',
          pin: true,
          scrub: 1,
          onEnter: () => setChromeVisible(false),
          onEnterBack: () => setChromeVisible(false),
          onUpdate: (self) => {
            const p = self.progress;

            let stageIdx = 0;
            if (p >= 0.82) stageIdx = 4;
            else if (p >= 0.62) stageIdx = 3;
            else if (p >= 0.4) stageIdx = 2;
            else if (p >= 0.2) stageIdx = 1;

            if (stageIdx !== currentStage) {
              currentStage = stageIdx;
              setActiveStageIdx(stageIdx);
              if (stageIdx !== 3) {
                quickRotY(0);
                quickRotX(0);
                quickMoveX(0);
                quickMoveY(0);
              }
            }

            // Compute continuous morph transforms for all 9 cards
            cardRefs.current.forEach((el, i) => {
              if (!el) return;

              const col = (i % 3) - 1;
              const row = Math.floor(i / 3) - 1;
              const gridX = col * 224;
              const gridY = row * 150;

              let x;
              let y;
              let z = 0;
              let rotY = 0;
              let rotZ = 0;
              let scale;
              let opacity;

              if (p < 0.2) {
                // Stage 1: Staggered Scroll Reveal -> 3x3 Grid
                const local = clamp01(p / 0.16);
                const staggerStart = i * 0.04;
                const t = clamp01((local - staggerStart) / (1 - staggerStart));
                const ease = 1 - Math.pow(1 - t, 3);
                const origin = REVEAL_ORIGINS[i];
                x = lerp(origin.x, gridX, ease);
                y = lerp(origin.y, gridY, ease);
                scale = lerp(0.72, 1, ease);
                opacity = lerp(0, 1, ease);
              } else if (p < 0.4) {
                // Stage 2: 3x3 Grid -> Horizontal Slider
                const t = clamp01((p - 0.2) / 0.2);
                const morph = clamp01(t / 0.28);
                const sweep = clamp01((t - 0.12) / 0.88);
                const focusIdx = lerp(1.5, 6.5, sweep);
                const trackX = (i - focusIdx) * 260;
                const dist = Math.abs(i - focusIdx);
                const sliderScale = 1.18 - Math.min(1, dist) * 0.28;
                const sliderOpacity = 1 - Math.min(0.68, dist * 0.34);

                x = lerp(gridX, trackX, morph);
                y = lerp(gridY, 0, morph);
                scale = lerp(1, sliderScale, morph);
                opacity = lerp(1, sliderOpacity, morph);
              } else if (p < 0.62) {
                // Stage 3: Horizontal Slider -> 3D Cylinder Carousel
                const t = clamp01((p - 0.4) / 0.22);
                const morph = clamp01(t / 0.3);
                const radius = 370;
                const baseAngle = (i / cards.length) * Math.PI * 2;
                const spin = t * Math.PI * 1.45;
                const angle = baseAngle + spin;

                const cx = Math.sin(angle) * radius;
                const cz = Math.cos(angle) * radius - radius;
                const cRotY = (angle * 180) / Math.PI;
                const depth = (Math.cos(angle) + 1) / 2;
                const cScale = 0.68 + 0.38 * depth;
                const cOpacity = 0.22 + 0.78 * depth;

                const prevX = (i - 6.5) * 260;
                x = lerp(prevX, cx, morph);
                y = 0;
                z = lerp(0, cz, morph);
                rotY = lerp(0, cRotY, morph);
                scale = lerp(0.9, cScale, morph);
                opacity = lerp(0.85, cOpacity, morph);
              } else if (p < 0.82) {
                // Stage 4: 3D Carousel -> Depth Parallax Scatter
                const t = clamp01((p - 0.62) / 0.2);
                const morph = clamp01(t / 0.35);
                const sc = PARALLAX_SCATTER[i];
                const parallaxY = sc.y + (0.5 - t) * sc.speed;

                const angle = (i / cards.length) * Math.PI * 2 + Math.PI * 1.45;
                const radius = 370;
                const cx = Math.sin(angle) * radius;
                const cz = Math.cos(angle) * radius - radius;

                x = lerp(cx, sc.x, morph);
                y = lerp(0, parallaxY, morph);
                z = lerp(cz, sc.z, morph);
                rotY = lerp((angle * 180) / Math.PI, 0, morph);
                rotZ = lerp(0, sc.rot, morph);
                scale = lerp(0.95, 0.92 + (sc.z + 120) / 800, morph);
                opacity = lerp(0.85, 0.92, morph);
              } else {
                // Stage 5: Fade out cards for VA SVG Motion
                const t = clamp01((p - 0.82) / 0.08);
                const sc = PARALLAX_SCATTER[i];
                x = sc.x;
                y = sc.y - t * 40;
                z = sc.z;
                rotZ = sc.rot;
                scale = lerp(0.95, 0.75, t);
                opacity = lerp(0.92, 0, t);
              }

              el.style.transform = `translate3d(${x}px, ${y}px, ${z}px) rotateY(${rotY}deg) rotateZ(${rotZ}deg) scale(${scale})`;
              el.style.opacity = String(opacity);
            });

            // Stage 5 SVG Motion reveal
            if (svgWrapRef.current) {
              const svgFade = clamp01((p - 0.83) / 0.05);
              svgWrapRef.current.style.opacity = String(svgFade);
              svgWrapRef.current.style.transform = `scale(${lerp(0.92, 1, svgFade)})`;
            }

            if (p >= 0.82) {
              const local = clamp01((p - 0.82) / 0.18);
              const stroke = clamp01(local / 0.55);
              const fill = clamp01((local - 0.48) / 0.28);
              const glow = clamp01((local - 0.68) / 0.32);
              setSvgState({ stroke, fill, glow });
            }
          },
        });

        return () => {
          pinned.removeEventListener('pointermove', handlePointerMove);
        };
      });

      return () => mm.revert();
    },
    { scope: containerRef, dependencies: [reducedMotion, cards.length] }
  );

  const activeStage = STAGES[activeStageIdx];

  return (
    <section
      ref={containerRef}
      aria-label="Frontend Skills"
      className="dark-surface bg-ink text-bg border-b border-dark-outline"
    >
      {/* Intro: Scroll-Driven Transition Header */}
      <div className="px-page-margin-mobile lg:px-page-margin py-gutter-xl lg:py-section border-b border-dark-outline flex flex-col items-center text-center gap-gutter-md">
        <span className="type-mono-sm uppercase tracking-widest text-gray-500">
          03 / MOTION &amp; ARCHITECTURE
        </span>
        <h2 className="type-display-lg uppercase text-bg">FRONTEND SKILLS</h2>
        <p className="max-w-xl text-sm sm:text-base text-gray-300 leading-relaxed">
          An interactive layout-morphing choreography powered live by GSAP ScrollTrigger — one
          persistent set of elements transforming across five spatial stages.
        </p>
      </div>

      {/* Desktop Pinned 5-Stage Morphing Area */}
      <div
        ref={pinnedRef}
        className="hidden lg:flex relative h-screen w-full overflow-hidden items-center justify-center bg-ink"
        style={{ perspective: '1200px' }}
      >
        {/* Top-Right Live Stage Progress */}
        <div className="absolute top-8 right-12 z-30 flex items-center gap-3 type-mono-sm uppercase text-gray-500">
          {STAGES.map((st, idx) => (
            <span
              key={st.id}
              className={
                idx === activeStageIdx
                  ? 'text-bg border-b border-bg pb-0.5 transition-colors'
                  : 'text-gray-500 transition-colors'
              }
            >
              {st.index}
            </span>
          ))}
        </div>

        {/* Center 3D Transform Stage */}
        <div
          ref={stageFieldRef}
          className="relative w-0 h-0 flex items-center justify-center will-change-transform"
          style={{ transformStyle: 'preserve-3d' }}
        >
          {cards.map((card, idx) => (
            <div
              key={card.code}
              ref={(el) => {
                cardRefs.current[idx] = el;
              }}
              style={{
                marginLeft: '-102px',
                marginTop: '-66px',
                backfaceVisibility: 'hidden',
              }}
              className="absolute w-[204px] h-[132px] bg-ink-soft border border-dark-outline rounded p-4 flex flex-col justify-between will-change-transform select-none"
            >
              <div className="flex items-center justify-between">
                <span className="type-mono-sm text-gray-500">{card.code}</span>
                <span className="type-mono-sm text-[10px] uppercase text-gray-500">{card.tag}</span>
              </div>
              <span className="font-display text-lg font-semibold tracking-tight text-bg">
                {card.name}
              </span>
            </div>
          ))}
        </div>

        {/* Stage 5: VA Vector Logo SVG Motion */}
        <div
          ref={svgWrapRef}
          style={{ opacity: 0 }}
          className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center gap-4 will-change-transform"
        >
          <VaLogoSvg
            strokeProgress={svgState.stroke}
            fillOpacity={svgState.fill}
            glowOpacity={svgState.glow}
          />
          <span className="type-mono-sm uppercase tracking-widest text-gray-500">
            VECTOR MOTION · 60FPS GPU COMPOSITED
          </span>
        </div>

        {/* Bottom-Left Stage Label Indicator */}
        <div className="absolute bottom-10 left-12 z-30 flex flex-col gap-1">
          <span className="type-mono-sm uppercase text-gray-500">ACTIVE STAGE</span>
          <div
            key={activeStage.id}
            className="font-display text-2xl font-semibold tracking-tight text-bg transition-opacity duration-300"
          >
            {activeStage.index} — {activeStage.label}
          </div>
        </div>
      </div>

      {/* Mobile / Reduced-Motion Clean Grid Fallback */}
      <div className="lg:hidden px-page-margin-mobile py-gutter-lg flex flex-col gap-gutter-lg">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {cards.map((card) => (
            <div
              key={card.code}
              className="bg-ink-soft border border-dark-outline rounded p-4 flex flex-col justify-between gap-4"
            >
              <div className="flex items-center justify-between">
                <span className="type-mono-sm text-gray-500">{card.code}</span>
                <span className="type-mono-sm text-gray-500">{card.tag}</span>
              </div>
              <span className="font-display text-lg font-semibold text-bg">{card.name}</span>
            </div>
          ))}
        </div>
        <div className="flex flex-col items-center gap-3 py-6 border-t border-dark-outline">
          <VaLogoSvg strokeProgress={1} fillOpacity={1} glowOpacity={0.5} />
          <span className="type-mono-sm uppercase text-gray-500">VECTOR MOTION</span>
        </div>
      </div>
    </section>
  );
}
