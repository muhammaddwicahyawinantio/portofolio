import { useEffect, useRef, useState } from 'react';
import { gsap, MOTION } from '../../lib/motion.js';
import { useReducedMotion } from '../../lib/reducedMotion.js';
import { FALLBACK_PROFILE } from '../landing/api.js';
import {
  usePublicEducation,
  usePublicExperiences,
  usePublicProfile,
  usePublicSkills,
} from './api.js';

const SKILL_GROUPS = [
  { key: 'frontend', label: 'FRONTEND' },
  { key: 'backend', label: 'BACKEND' },
  { key: 'database', label: 'DATABASE' },
  { key: 'tools', label: 'TOOLS' },
];

export function AboutPage() {
  const bioRef = useRef(null);
  const reducedMotion = useReducedMotion();
  const [expandedId, setExpandedId] = useState(null);

  const profileQuery = usePublicProfile();
  const experiencesQuery = usePublicExperiences();
  const educationQuery = usePublicEducation();
  const skillsQuery = usePublicSkills();

  const profile = profileQuery.data || FALLBACK_PROFILE;
  const experiences = experiencesQuery.data || [];
  const education = educationQuery.data || [];
  const skills = skillsQuery.data || [];

  const activeExpandedId =
    expandedId !== null ? expandedId : experiences[0]?._id || null;

  useEffect(() => {
    const el = bioRef.current;
    if (!el || reducedMotion) return undefined;

    const ctx = gsap.context(() => {
      gsap.from('.bio-reveal', {
        y: 28,
        opacity: 0,
        duration: MOTION.durationBase,
        stagger: 0.1,
        ease: MOTION.ease,
      });
    }, bioRef);

    return () => ctx.revert();
  }, [reducedMotion]);

  const bioParagraphs =
    profile.bioParagraphs?.length > 0
      ? profile.bioParagraphs
      : [
          'Full-stack developer based in Banjarmasin who builds web software where structural backend discipline meets expressive frontend motion.',
        ];

  return (
    <div className="bg-bg text-ink">
      {/* Top 2-Column Section: Self Card + Biography */}
      <section
        ref={bioRef}
        className="px-page-margin-mobile lg:px-page-margin py-gutter-xl lg:py-section border-b border-line"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
          {/* Self Card */}
          <aside className="lg:col-span-4">
            <div className="group bg-surface text-ink border border-line rounded p-gutter-md flex flex-col gap-gutter-md transition-transform duration-300 ease-[var(--ease-ui)] hover:-translate-y-1">
              <div className="w-full aspect-[4/5] bg-bg border border-line rounded-sm overflow-hidden flex items-center justify-center">
                {profile.avatar?.url ? (
                  <img
                    src={profile.avatar.url}
                    alt={profile.avatar.alt || `Portrait of ${profile.fullName}`}
                    className="w-full h-full object-cover grayscale transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                ) : (
                  <div className="flex flex-col items-center gap-2 text-center p-6">
                    <span className="font-display text-6xl font-bold tracking-tight text-ink">
                      DC
                    </span>
                    <span className="type-mono-sm uppercase text-gray-500">
                      PORTRAIT VIA ADMIN MEDIA
                    </span>
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <span className="type-mono-sm uppercase text-gray-700">
                  {(profile.location || 'BANJARMASIN, ID').toUpperCase()} — WITA
                </span>
                <h2 className="type-headline-md text-ink">{profile.fullName}</h2>
                <p className="text-base text-gray-700">{profile.headline}</p>
                {profile.openForWork && (
                  <span className="mt-1 w-fit inline-flex items-center gap-2 px-3 py-1 rounded-full bg-bg border border-line type-mono-sm uppercase text-ink">
                    <span className="w-2 h-2 rounded-full bg-ink" aria-hidden="true" />
                    <span>{profile.availabilityLabel || 'Open for work'}</span>
                  </span>
                )}
              </div>

              {profile.socials?.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-line">
                  {profile.socials.map((soc: any) => (
                    <a
                      key={soc.label}
                      href={soc.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-surface text-ink border border-line hover:bg-ink hover:text-bg hover:border-ink transition-colors duration-150 type-mono-sm uppercase"
                    >
                      <span>{soc.label}</span>
                      <span aria-hidden="true">↗</span>
                    </a>
                  ))}
                </div>
              )}
            </div>
          </aside>

          {/* Oversized About + Biography */}
          <div className="lg:col-span-7 lg:col-start-6 flex flex-col gap-gutter-lg">
            <div className="flex flex-col gap-gutter-sm">
              <span className="type-mono-sm uppercase text-gray-700">01 / BIOGRAPHY</span>
              <h1 className="type-display-ai text-ink">About</h1>
            </div>

            <div className="flex flex-col gap-gutter-md max-w-prose">
              {bioParagraphs.map((paragraph: string, index: number) => (
                <p key={index} className="bio-reveal text-xl leading-relaxed text-gray-700">
                  {paragraph}
                </p>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Experience Timeline */}
      <section className="px-page-margin-mobile lg:px-page-margin py-gutter-xl lg:py-section border-b border-line">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-md">
          <div className="lg:col-span-4 flex flex-col gap-gutter-xs">
            <span className="type-mono-sm uppercase text-gray-700">02 / EXPERIENCE</span>
            <h2 className="type-headline-lg text-ink">Career Timeline</h2>
          </div>

          <div className="lg:col-span-8">
            {experiencesQuery.isLoading ? (
              <span className="type-mono-sm text-gray-500">LOADING EXPERIENCE...</span>
            ) : experiences.length === 0 ? (
              <span className="type-mono-sm text-gray-500">NO EXPERIENCE ENTRIES YET</span>
            ) : (
              <div className="border-l border-line pl-gutter-md lg:pl-gutter-lg flex flex-col gap-gutter-lg">
                {experiences.map((exp: any) => {
                  const isOpen = activeExpandedId === exp._id;
                  return (
                    <article key={exp._id} className="border-b border-line pb-gutter-md last:border-b-0">
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setExpandedId(isOpen ? '' : exp._id)}
                        className="w-full text-left grid grid-cols-1 md:grid-cols-12 gap-gutter-sm items-baseline group"
                      >
                        <span className="md:col-span-3 type-mono-sm uppercase text-gray-700">
                          {exp.periodLabel}
                        </span>
                        <span className="md:col-span-4 type-headline-md text-ink">
                          {exp.role}
                          {exp.company ? ` — ${exp.company}` : ''}
                        </span>
                        <span className="md:col-span-4 text-base text-gray-700">{exp.summary}</span>
                        <span className="md:col-span-1 md:text-right type-mono-sm uppercase text-ink">
                          {isOpen ? '−' : '+'}
                        </span>
                      </button>

                      {isOpen && (
                        <div className="pt-gutter-sm md:grid md:grid-cols-12 md:gap-gutter-sm">
                          <div className="md:col-span-9 md:col-start-4 bg-surface border border-line rounded p-gutter-md flex flex-col gap-2">
                            {exp.description && (
                              <p className="text-base text-gray-700">{exp.description}</p>
                            )}
                            {exp.stack?.length > 0 && (
                              <span className="type-mono-sm uppercase text-gray-700">
                                STACK: {exp.stack.join(' · ')}
                              </span>
                            )}
                          </div>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Education */}
      <section className="px-page-margin-mobile lg:px-page-margin py-gutter-xl lg:py-section border-b border-line">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-md">
          <div className="lg:col-span-4 flex flex-col gap-gutter-xs">
            <span className="type-mono-sm uppercase text-gray-700">03 / EDUCATION</span>
            <h2 className="type-headline-lg text-ink">Academic &amp; Leadership</h2>
          </div>

          <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-gutter-md items-stretch">
            {educationQuery.isLoading ? (
              <span className="type-mono-sm text-gray-500">LOADING EDUCATION...</span>
            ) : education.length === 0 ? (
              <span className="type-mono-sm text-gray-500">NO EDUCATION ENTRIES YET</span>
            ) : (
              education.map((edu: any) => (
                <article
                  key={edu._id}
                  className="bg-surface text-ink border border-line rounded p-gutter-md flex flex-col justify-between gap-gutter-sm"
                >
                  <div className="flex flex-col gap-gutter-xs">
                    <span className="type-mono-sm uppercase text-gray-700">
                      {edu.periodLabel} · {edu.kind}
                    </span>
                    <h3 className="font-display text-lg font-semibold text-ink">
                      {edu.title} — {edu.institution}
                    </h3>
                  </div>
                  {edu.description && <p className="text-base text-gray-700">{edu.description}</p>}
                </article>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Tech Stack Grouped Grid */}
      <section className="px-page-margin-mobile lg:px-page-margin py-gutter-xl lg:py-section">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-md">
          <div className="lg:col-span-4 flex flex-col gap-gutter-xs">
            <span className="type-mono-sm uppercase text-gray-700">04 / TECH STACK</span>
            <h2 className="type-headline-lg text-ink">Tools &amp; Runtime</h2>
          </div>

          <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
            {SKILL_GROUPS.map((group) => {
              const groupSkills = skills.filter((s: any) => s.group === group.key);
              return (
                <div
                  key={group.key}
                  className="flex flex-col gap-gutter-sm pb-gutter-md border-b border-line"
                >
                  <span className="type-mono-sm uppercase text-gray-700">{group.label}</span>
                  <div className="flex flex-wrap gap-2">
                    {groupSkills.length === 0 ? (
                      <span className="type-mono-sm text-gray-500">—</span>
                    ) : (
                      groupSkills.map((skill: any) => (
                        <span
                          key={skill._id}
                          className="inline-flex items-center px-4 py-1.5 rounded-full bg-surface text-ink border border-line hover:bg-ink hover:text-bg hover:border-ink transition-colors duration-150 type-mono-sm uppercase"
                        >
                          {skill.name}
                        </span>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
