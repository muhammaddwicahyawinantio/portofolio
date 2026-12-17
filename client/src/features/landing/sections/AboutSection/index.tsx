import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useChromeVisibility } from '../../../../app/chromeContext.js';
import { useReducedMotion } from '../../../../lib/reducedMotion.js';
import type { Profile } from '../../../../types/domain.ts';
import { useAboutAnimations } from './useAboutAnimations.js';

interface ProcessStage {
  num: string;
  label: string;
  description: string;
  deliverables: string[];
}

const PROCESS_STAGES: ProcessStage[] = [
  {
    num: '1',
    label: '[ RESEARCH ]',
    description:
      'We start by digging deep into your business, audience, and competitive landscape to uncover what truly sets you apart.',
    deliverables: [
      'Audience personas',
      'Brand story & values',
      'Tone of voice',
      'Competitor & gap analysis',
    ],
  },
  {
    num: '2',
    label: '[ DIRECTION ]',
    description:
      'Translating insights into a clear visual and interactive direction, shaping the aesthetic, structure, and user journey.',
    deliverables: [
      'Moodboard & art direction',
      'Brand design guide',
      'Wireframes',
      'High-fidelity design',
      'Interactive prototype',
    ],
  },
  {
    num: '3',
    label: '[ BUILD ]',
    description:
      'Bringing the design to life with clean, performant code, fluid motion choreography, and seamless cross-device responsiveness.',
    deliverables: [
      'Design system',
      'Frontend development',
      'Motion implementation',
      'CMS configuration',
      'Cross-device QA',
    ],
  },
  {
    num: '4',
    label: '[ LAUNCH ]',
    description:
      'Finalising every technical detail for speed, accessibility, and visibility before going live and supporting your growth.',
    deliverables: [
      'Lighthouse optimisation',
      'Accessibility pass',
      'Technical SEO',
      'Analytics setup',
      'Post-launch support',
    ],
  },
];

export function AboutSection({ profile: _profile }: { profile?: Profile }) {
  const { t } = useTranslation();
  const stages = t('home.process.stages', { returnObjects: true }) as ProcessStage[];
  const processStages = Array.isArray(stages) && stages.length > 0 ? stages : PROCESS_STAGES;
  const sectionRef = useRef<HTMLElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const titleRef = useRef<HTMLHeadingElement | null>(null);
  const scrollCueRef = useRef<HTMLDivElement | null>(null);
  const counterWrapRef = useRef<HTMLDivElement | null>(null);
  const progressWrapRef = useRef<HTMLDivElement | null>(null);
  const progressFillRef = useRef<HTMLDivElement | null>(null);
  const contentGridRef = useRef<HTMLDivElement | null>(null);
  const digitMaskRef = useRef<HTMLSpanElement | null>(null);
  const labelMaskRef = useRef<HTMLSpanElement | null>(null);
  const descRef = useRef<HTMLParagraphElement | null>(null);
  const deliverablesRef = useRef<HTMLUListElement | null>(null);

  const [activeStage, setActiveStage] = useState(0);
  const reducedMotion = useReducedMotion();
  const { setChromeVisible } = useChromeVisibility();

  useEffect(() => {
    const video = videoRef.current;
    if (!video || reducedMotion) return undefined;

    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;
    video.setAttribute('muted', '');
    video.setAttribute('playsinline', '');
    video.setAttribute('webkit-playsinline', '');

    const tryPlay = () => {
      if (video.paused && typeof video.play === 'function') {
        const playPromise = video.play() as Promise<void> | undefined;
        if (playPromise && typeof playPromise.catch === 'function') {
          void playPromise.catch(() => {});
        }
      }
    };

    tryPlay();
    video.addEventListener('loadedmetadata', tryPlay);
    video.addEventListener('loadeddata', tryPlay);
    video.addEventListener('canplay', tryPlay);

    const onUserGesture = () => tryPlay();
    window.addEventListener('touchstart', onUserGesture, { once: true, passive: true });
    window.addEventListener('pointerdown', onUserGesture, { once: true, passive: true });
    window.addEventListener('scroll', onUserGesture, { once: true, passive: true });

    let observer: IntersectionObserver | undefined;
    if (typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        ([entry]) => {
          if (entry?.isIntersecting) tryPlay();
        },
        { threshold: 0.1 }
      );
      observer.observe(video);
    }

    return () => {
      video.removeEventListener('loadedmetadata', tryPlay);
      video.removeEventListener('loadeddata', tryPlay);
      video.removeEventListener('canplay', tryPlay);
      window.removeEventListener('touchstart', onUserGesture);
      window.removeEventListener('pointerdown', onUserGesture);
      window.removeEventListener('scroll', onUserGesture);
      observer?.disconnect();
    };
  }, [reducedMotion]);

  const handleStageChange = useCallback((stage: number) => {
    setActiveStage(stage);
  }, []);

  useAboutAnimations({
    sectionRef,
    videoRef,
    titleRef,
    scrollCueRef,
    counterWrapRef,
    progressWrapRef,
    progressFillRef,
    contentGridRef,
    digitMaskRef,
    labelMaskRef,
    descRef,
    deliverablesRef,
    activeStage,
    onStageChange: handleStageChange,
    setChromeVisible,
  });

  const stage = processStages[activeStage] ?? processStages[0];

  return (
    <section
      id="about"
      ref={sectionRef}
      aria-label="The Process"
      className="dark-surface relative w-full h-svh min-h-[600px] bg-black text-white overflow-hidden select-none"
    >
      {/* Full-bleed background video with entry parallax */}
      <video
        ref={videoRef}
        src="/aboutsection.mp4"
        poster="/aboutsection-poster.webp"
        autoPlay={!reducedMotion}
        muted
        loop
        playsInline
        preload="auto"
        disablePictureInPicture
        aria-hidden="true"
        className="bg-autoplay-video pointer-events-none absolute inset-0 w-full h-full object-cover scale-[1.36] will-change-transform"
      />

      {/* Monochrome scrim for WCAG AA text & progress bar legibility over bright video frames */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/75 via-black/45 to-black/85"
      />

      {/* Foreground Content Layer */}
      <div className="relative z-10 w-full h-full flex flex-col justify-between px-5 sm:px-10 lg:px-14 py-6 sm:py-8 lg:py-10 drop-shadow-[0_1px_12px_rgba(0,0,0,0.55)]">
        {/* Top Bar: Morphing Title (centered top-center) + Stage Counter (right) */}
        <div className="relative flex items-start justify-end gap-6 min-h-[2.5rem] sm:min-h-[3rem] shrink-0">
          <div
            className={
              reducedMotion
                ? 'flex-1 flex justify-center'
                : 'pointer-events-none absolute inset-x-0 top-0 flex justify-center'
            }
          >
            <h2
              ref={titleRef}
              className={
                reducedMotion
                  ? 'font-display font-bold tracking-[-0.04em] leading-none text-white whitespace-nowrap text-2xl sm:text-3xl lg:text-4xl'
                  : 'font-display font-bold tracking-[-0.04em] leading-[0.9] text-white whitespace-nowrap will-change-transform origin-top text-[clamp(2.75rem,11vw,9.5rem)]'
              }
            >
              {t('home.process.title')}
            </h2>
          </div>

          {/* Odometer Counter (1 — 4) in Top-Right */}
          <div
            ref={counterWrapRef}
            className="shrink-0 flex items-center gap-1.5 type-mono-sm text-sm sm:text-base tracking-widest text-white tabular-nums"
          >
            <span className="inline-block overflow-hidden h-6 leading-6">
              <span ref={digitMaskRef} className="inline-block">
                {stage.num}
              </span>
            </span>
            <span className="text-white/50">—</span>
            <span className="text-white/75">{processStages.length}</span>
          </div>
        </div>

        {/* Intro Scroll Indicator (bottom-right during 0-15%, fades out during morph) */}
        <div
          ref={scrollCueRef}
          aria-hidden="true"
          className="pointer-events-none absolute right-6 sm:right-10 lg:right-14 bottom-8 sm:bottom-10 lg:bottom-12 flex flex-col items-center gap-3"
        >
          <span className="block w-px h-10 bg-white/70" />
          <span className="type-mono-sm text-[11px] uppercase tracking-[0.22em] text-white/85">
            {t('home.process.scroll')}
          </span>
        </div>

        {/* Bottom Area: Progressive Line Fill + Asymmetric 2-Column Stage Grid */}
        <div className="flex flex-col gap-4 sm:gap-6 mt-auto shrink-0">
          {/* 2-layer Progressive Line Fill (25% -> 50% -> 75% -> 100%) */}
          <div
            ref={progressWrapRef}
            role="progressbar"
            aria-label="Process stage progress"
            aria-valuemin={25}
            aria-valuemax={100}
            aria-valuenow={(activeStage + 1) * 25}
            className="relative w-full h-px bg-white/25 overflow-hidden"
          >
            <div ref={progressFillRef} className="absolute inset-0 bg-white origin-left" />
          </div>

          {/* Asymmetric 2-Column Content Grid */}
          <div
            ref={contentGridRef}
            className="grid grid-cols-1 md:grid-cols-12 gap-5 md:gap-8 items-start"
          >
            {/* Left Column (~55%): Bracketed Stage Label */}
            <div className="md:col-span-6 lg:col-span-7">
              <div className="overflow-hidden h-7 sm:h-8 leading-7 sm:leading-8">
                <span
                  ref={labelMaskRef}
                  className="inline-block type-mono-sm text-sm sm:text-base font-medium uppercase tracking-[0.18em] text-white"
                >
                  {stage.label}
                </span>
              </div>
            </div>

            {/* Right Column (~45% starting ~55-60%): Description + 2-Col Deliverables */}
            <div className="md:col-span-6 lg:col-span-5 flex flex-col gap-4">
              <p
                ref={descRef}
                className="font-body text-lg sm:text-xl lg:text-2xl leading-relaxed text-white pb-3.5 border-b border-white/35"
              >
                {stage.description}
              </p>

              <ul
                ref={deliverablesRef}
                className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 text-sm sm:text-base font-bold text-white/90"
              >
                {stage.deliverables.map((item) => (
                  <li key={item} className="list-none">
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Reduced-motion fallback stage switcher so all 4 stages remain accessible */}
          {reducedMotion && (
            <div className="flex flex-wrap items-center gap-2 pt-2">
              {processStages.map((item, idx) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => setActiveStage(idx)}
                  className={`px-3 py-1 type-mono-sm text-xs uppercase border transition-colors ${
                    idx === activeStage
                      ? 'bg-white text-black border-white'
                      : 'bg-transparent text-white/75 border-white/30 hover:border-white'
                  }`}
                >
                  {item.num}. {item.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
