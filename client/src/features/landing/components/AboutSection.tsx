import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { useGSAP } from '@gsap/react';
import { gsap, ScrollTrigger } from '../../../lib/motion.js';
import { useReducedMotion } from '../../../lib/reducedMotion.js';
import { useChromeVisibility } from '../../../app/chromeContext.js';
import type { Profile } from '../../../types/domain.ts';

const SERVICES = [
  {
    num: '01',
    title: 'Full-Stack Engineering',
    desc: 'End-to-end web applications built with React, Node.js, Express, and MongoDB — structured for maintainability and speed.',
  },
  {
    num: '02',
    title: 'Design Systems & UI',
    desc: 'Token-driven Swiss editorial interfaces, accessible component libraries, and sharp typographic hierarchy.',
  },
  {
    num: '03',
    title: 'Motion & 3D Web',
    desc: 'Choreographed GSAP ScrollTrigger timelines, smooth Lenis scrolling, and interactive Three.js experiences.',
  },
  {
    num: '04',
    title: 'API & Architecture',
    desc: 'REST & SSE streaming backends, validation pipelines, and pragmatic performance tuning from database to edge.',
  },
];

const PORTRAIT_FALLBACK =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 480" fill="none">
      <rect width="400" height="480" fill="#F2F2F2"/>
      <circle cx="200" cy="170" r="64" fill="#0A0A0A"/>
      <path d="M84 460c10-104 60-164 116-164s106 60 116 164H84z" fill="#0A0A0A"/>
    </svg>`
  );

export function AboutSection({ profile }: { profile?: Profile }) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const profileRef = useRef<HTMLDivElement | null>(null);
  const reducedMotion = useReducedMotion();
  const { setChromeVisible } = useChromeVisibility();

  useGSAP(
    () => {
      const profileEl = profileRef.current;
      if (!profileEl) return undefined;

      ScrollTrigger.create({
        trigger: profileEl,
        start: 'top 80%',
        onEnter: () => setChromeVisible(true),
        onEnterBack: () => setChromeVisible(true),
      });

      if (!reducedMotion) {
        gsap.from('.about-service-card', {
          y: 28,
          opacity: 0,
          duration: 0.65,
          stagger: 0.08,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top 78%',
            once: true,
          },
        });
      }
      return undefined;
    },
    { scope: sectionRef, dependencies: [reducedMotion] }
  );

  const portraitSrc = profile?.avatar?.url || profile?.heroImage?.url || PORTRAIT_FALLBACK;

  return (
    <section
      id="about"
      ref={sectionRef}
      aria-label="About Me"
      className="bg-bg text-ink px-page-margin-mobile lg:px-page-margin py-gutter-xl lg:py-section border-b border-line"
    >
      <div className="flex items-center justify-between pb-gutter-md border-b border-line">
        <span className="type-mono-sm uppercase text-gray-700">04 / ABOUT ME</span>
        <Link
          to="/about"
          className="inline-flex items-center gap-1 type-mono-sm uppercase text-ink hover:underline"
        >
          <span>Full Biography</span>
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      <div className="pt-gutter-xl pb-gutter-xl border-b border-line flex flex-col gap-gutter-lg">
        <h2 className="type-display-lg uppercase text-ink">ABOUT ME</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md">
          {SERVICES.map((svc) => (
            <article
              key={svc.num}
              className="about-service-card bg-surface border border-line rounded p-gutter-md flex flex-col justify-between gap-gutter-lg hover:border-ink transition-colors duration-150"
            >
              <span className="type-mono-sm text-gray-500">{svc.num}</span>
              <div className="flex flex-col gap-2">
                <h3 className="font-display text-xl font-semibold tracking-tight text-ink">
                  {svc.title}
                </h3>
                <p className="text-sm leading-relaxed text-gray-700">{svc.desc}</p>
              </div>
            </article>
          ))}
        </div>
      </div>

      <div
        ref={profileRef}
        className="pt-gutter-xl grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-center"
      >
        <div className="lg:col-span-5">
          <div className="bg-surface border border-line rounded overflow-hidden aspect-[4/5] max-w-md mx-auto lg:mx-0">
            <img
              src={portraitSrc}
              alt={profile?.fullName || 'M. Dwi Cahya Winantio'}
              loading="lazy"
              className="w-full h-full object-cover grayscale contrast-105"
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = PORTRAIT_FALLBACK;
              }}
            />
          </div>
        </div>

        <div className="lg:col-span-7 flex flex-col gap-gutter-md">
          <span className="type-mono-sm uppercase text-gray-500">
            {profile?.fullName || 'M. Dwi Cahya Winantio'} · {profile?.location || 'Banjarmasin, ID'}
          </span>
          <h3 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold uppercase tracking-tight leading-[0.95] text-ink">
            DESIGN-MINDED.
            <br />
            DEVELOPER-HEARTED.
          </h3>
          <p className="text-base sm:text-lg leading-relaxed text-gray-700 max-w-2xl">
            {profile?.bioShort ||
              profile?.subheadline ||
              'Building fast, considered web experiences — bridging editorial clarity with resilient full-stack engineering.'}
          </p>
          <div className="flex flex-wrap items-center gap-4 pt-2">
            <Link
              to="/about"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-ink text-bg text-sm font-medium hover:bg-gray-700 transition-colors"
            >
              <span>Read full story</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              to="/contact?tab=booking"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-ink text-ink text-sm font-medium hover:bg-ink hover:text-bg transition-colors"
            >
              <span>Book a 30-min call</span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
