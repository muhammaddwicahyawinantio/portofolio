import { useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowUpRight, Globe } from 'lucide-react';
import FlipCard from '../../components/ui/FlipCard.jsx';
import { getLocalized, getLocalizedArray } from '../../lib/i18n.js';
import { resolveApiUrl } from '../../lib/absolutize.js';
import { ToolMesh, type ToolMeshCategory, type ToolMeshTool } from '../../components/ui/tool-mesh.jsx';
import { FALLBACK_PROFILE } from '../landing/api.js';
import {
  usePublicEducation,
  usePublicExperiences,
  usePublicProfile,
  usePublicSkills,
} from './api.js';
import { useAboutPageAnimations } from './useAboutPageAnimations.js';
import { WorkMusicSection } from '../music/components/WorkMusicSection.jsx';

const simpleIcon = (slug: string) =>
  `https://cdn.jsdelivr.net/npm/simple-icons@13/icons/${slug}.svg`;

const SLUG_OVERRIDES: Record<string, string> = {
  'node.js': 'nodedotjs',
  nodejs: 'nodedotjs',
  'next.js': 'nextdotjs',
  nextjs: 'nextdotjs',
  'three.js': 'threedotjs',
  threejs: 'threedotjs',
  'tailwind css': 'tailwindcss',
  tailwindcss: 'tailwindcss',
  gsap: 'greensock',
  'c++': 'cplusplus',
};

function resolveToolLogo(name: string, icon?: string): string {
  const raw = (icon || '').trim();
  if (raw.startsWith('http://') || raw.startsWith('https://') || raw.startsWith('/')) {
    return raw;
  }
  if (raw) {
    return simpleIcon(raw.toLowerCase());
  }
  const lower = name.toLowerCase().trim();
  const slug = SLUG_OVERRIDES[lower] ?? lower.replace(/[^a-z0-9]/g, '');
  return simpleIcon(slug || 'code');
}

const DEFAULT_MESH_CATEGORIES: ToolMeshCategory[] = [
  {
    job: 'Frontend',
    tools: [
      { name: 'React', logo: simpleIcon('react') },
      { name: 'TypeScript', logo: simpleIcon('typescript') },
    ],
  },
  {
    job: 'Styling',
    tools: [
      { name: 'Tailwind CSS', logo: simpleIcon('tailwindcss') },
      { name: 'Figma', logo: simpleIcon('figma') },
    ],
  },
  {
    job: 'Backend',
    tools: [
      { name: 'Node.js', logo: simpleIcon('nodedotjs') },
      { name: 'Express', logo: simpleIcon('express') },
    ],
  },
  {
    job: 'Core',
    tools: [
      { name: 'TypeScript', logo: simpleIcon('typescript') },
      { name: 'React', logo: simpleIcon('react') },
    ],
  },
  {
    job: 'Database',
    tools: [
      { name: 'MongoDB', logo: simpleIcon('mongodb') },
      { name: 'PostgreSQL', logo: simpleIcon('postgresql') },
    ],
  },
  {
    job: 'Motion & 3D',
    tools: [
      { name: 'Three.js', logo: simpleIcon('threedotjs') },
      { name: 'GSAP', logo: simpleIcon('greensock') },
    ],
  },
  {
    job: 'Workflow',
    tools: [
      { name: 'GitHub', logo: simpleIcon('github') },
      { name: 'Docker', logo: simpleIcon('docker') },
    ],
  },
];

function buildToolMeshCategories(skills: any[]): ToolMeshCategory[] {
  if (!skills || skills.length === 0) return DEFAULT_MESH_CATEGORIES;
  const toTool = (s: any): ToolMeshTool => ({
    name: s.name,
    logo: resolveToolLogo(s.name, s.icon),
  });

  const byGroup = {
    frontend: skills.filter((s) => s.group === 'frontend').map(toTool),
    backend: skills.filter((s) => s.group === 'backend').map(toTool),
    database: skills.filter((s) => s.group === 'database').map(toTool),
    tools: skills.filter((s) => s.group === 'tools').map(toTool),
  };

  const all = skills.map(toTool);
  const pick = (list: ToolMeshTool[], fallback: ToolMeshTool[]) =>
    list.length > 0 ? list : fallback;

  return [
    { job: 'Frontend', tools: pick(byGroup.frontend, DEFAULT_MESH_CATEGORIES[0]!.tools) },
    { job: 'UI & Styling', tools: pick(byGroup.frontend.slice(1), DEFAULT_MESH_CATEGORIES[1]!.tools) },
    { job: 'Backend', tools: pick(byGroup.backend, DEFAULT_MESH_CATEGORIES[2]!.tools) },
    { job: 'Core Stack', tools: pick(all, DEFAULT_MESH_CATEGORIES[3]!.tools) },
    { job: 'Database', tools: pick(byGroup.database, DEFAULT_MESH_CATEGORIES[4]!.tools) },
    { job: 'Tools', tools: pick(byGroup.tools, DEFAULT_MESH_CATEGORIES[5]!.tools) },
    { job: 'Workflow', tools: pick(byGroup.tools.slice(1), DEFAULT_MESH_CATEGORIES[6]!.tools) },
  ];
}

export function AboutPage() {
  const { t, i18n } = useTranslation();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const profileQuery = usePublicProfile();
  const experiencesQuery = usePublicExperiences();
  const educationQuery = usePublicEducation();
  const skillsQuery = usePublicSkills();

  const profile = profileQuery.data || FALLBACK_PROFILE;
  const experiences = experiencesQuery.data || [];
  const education = educationQuery.data || [];
  const skills = useMemo(() => skillsQuery.data ?? [], [skillsQuery.data]);
  const meshCategories = useMemo(() => buildToolMeshCategories(skills), [skills]);

  const activeExpandedId =
    expandedId !== null ? expandedId : experiences[0]?._id || null;

  const depsKey = `${experiences.length}-${education.length}-${skills.length}-${i18n.language}`;
  useAboutPageAnimations({ rootRef, depsKey });

  const localizedBio = getLocalizedArray(profile.bioParagraphs, i18n.language);
  const bioParagraphs =
    localizedBio.length > 0 ? localizedBio : [t('about.bioFallback')];

  return (
    <div ref={rootRef} className="bg-bg text-ink">
      {/* 1. Sticky Split Editorial (Light #FAFAFA / #FFFFFF) */}
      <section className="px-page-margin-mobile lg:px-page-margin pt-16 pb-gutter-xl lg:py-section">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
          {/* Sticky Left Column: FlipCard (2 Admin-synced images) + Status Metadata */}
          <aside className="lg:col-span-4 lg:sticky lg:top-28">
            <div className="bg-surface text-ink border border-line rounded p-gutter-md flex flex-col gap-gutter-md">
              <div className="about-portrait-frame flex justify-center">
                <FlipCard
                  axis="y"
                  flipOnClick
                  draggable
                  tilt
                  tiltMax={10}
                  glare
                  glareOpacity={0.18}
                  hoverScale={1.02}
                  width={340}
                  height={425}
                  radius={12}
                  background="#141414"
                  color="#FAFAFA"
                  shadow
                  shadowColor="#000000"
                  shadowOpacity={0.28}
                  ariaLabel={`Flip portrait card for ${profile.fullName}`}
                  front={
                    profile.avatar?.url || profile.heroImage?.url ? (
                      <img
                        src={profile.avatar?.url || profile.heroImage?.url || ''}
                        alt={profile.avatar?.alt || `Portrait of ${profile.fullName}`}
                        className="about-portrait-img w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-center p-6 bg-bg text-ink border border-line rounded-[12px]">
                        <span className="font-display text-6xl font-bold tracking-tight text-ink">
                          DC
                        </span>
                        <span className="type-mono-sm uppercase text-gray-500">
                          FRONT IMAGE VIA ADMIN
                        </span>
                      </div>
                    )
                  }
                  back={
                    profile.aboutBackImage?.url || profile.heroImage?.url ? (
                      <img
                        src={profile.aboutBackImage?.url || profile.heroImage?.url || ''}
                        alt={
                          profile.aboutBackImage?.alt ||
                          `Secondary portrait of ${profile.fullName}`
                        }
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full p-6 flex flex-col justify-between bg-[#141414] text-[#FAFAFA]">
                        <span className="type-mono-sm uppercase text-white/60">02 / BACK</span>
                        <div className="flex flex-col gap-1">
                          <span className="font-display text-2xl font-bold">{profile.fullName}</span>
                          <span className="text-sm text-white/75">{getLocalized(profile.headline, i18n.language)}</span>
                        </div>
                        <span className="type-mono-sm uppercase text-white/50">
                          BACK IMAGE VIA ADMIN
                        </span>
                      </div>
                    )
                  }
                />
              </div>

              {profile.cvUrl && (
                <a
                  href={resolveApiUrl(profile.cvUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 w-full px-4 py-2.5 rounded-full bg-ink text-bg hover:opacity-90 transition-opacity duration-150 type-mono-sm uppercase"
                >
                  <span>{t('about.downloadCv')}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              )}

              <div className="flex flex-col gap-gutter-xs">
                <span className="type-mono-sm uppercase text-gray-700">
                  {(profile.location || 'BANJARMASIN, Indonesia').toUpperCase()}
                </span>
                <h2 className="type-headline-md text-ink">{profile.fullName}</h2>
                <p className="text-base text-gray-700">{getLocalized(profile.headline, i18n.language)}</p>
                {profile.openForWork && (
                  <span className="mt-1 w-fit inline-flex items-center gap-2 px-3 py-1 rounded-full bg-bg border border-line type-mono-sm uppercase text-ink">
                    <span className="w-2 h-2 rounded-full bg-ink" aria-hidden="true" />
                    <span>{getLocalized(profile.availabilityLabel, i18n.language) || t('about.openForWork')}</span>
                  </span>
                )}
              </div>

              {(profile.email || profile.socials?.length > 0) && (
                <nav
                  aria-label="Social links"
                  className="flex flex-wrap items-center gap-2 pt-3 border-t border-line"
                >
                  {profile.email && (
                    <a
                      href={`mailto:${profile.email}`}
                      aria-label={`Email (${profile.email})`}
                      title="Email"
                      className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-bg text-ink border border-line hover:bg-ink hover:text-bg hover:border-ink transition-colors duration-150"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        className="h-4 w-4"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <rect x="3" y="5" width="18" height="14" rx="2" />
                        <path d="m3 7 9 6 9-6" />
                      </svg>
                    </a>
                  )}
                  {(profile.socials || []).map((soc: { label: string; url: string; icon?: string }) => {
                    const iconKey = (soc.icon || '').toLowerCase().trim();
                    const key = `${soc.label} ${soc.url}`;
                    const isMail = iconKey === 'email' || /^mailto:/i.test(soc.url) || /\b(email|mail)\b/i.test(soc.label);
                    const isWhatsApp = iconKey === 'whatsapp' || /whatsapp|wa\.me/i.test(key);
                    const isGitHub = iconKey === 'github' || /github/i.test(key);
                    const isLinkedIn = iconKey === 'linkedin' || /linkedin/i.test(key);
                    const isInstagram = iconKey === 'instagram' || /instagram/i.test(key);
                    const isX = iconKey === 'x' || /\b(x|twitter)\b|x\.com|twitter\.com/i.test(key);
                    const isYouTube = iconKey === 'youtube' || /youtube|youtu\.be/i.test(key);
                    const isTikTok = iconKey === 'tiktok' || /tiktok/i.test(key);

                    return (
                      <a
                        key={`${soc.label}-${soc.url}`}
                        href={soc.url}
                        target={isMail ? undefined : '_blank'}
                        rel={isMail ? undefined : 'noreferrer'}
                        aria-label={soc.label}
                        title={soc.label}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-bg text-ink border border-line hover:bg-ink hover:text-bg hover:border-ink transition-colors duration-150"
                      >
                        {isWhatsApp ? (
                          <svg
                            viewBox="0 0 24 24"
                            className="h-4 w-4"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <path d="M21 11.5a8.5 8.5 0 0 1-12.6 7.4L3 20l1.1-5.1A8.5 8.5 0 1 1 21 11.5Z" />
                            <path d="M9.5 9.2c.2-.5.4-.5.7-.5h.5c.2 0 .4.1.5.4l.7 1.6c.1.2 0 .5-.1.6l-.4.5c-.1.2-.1.4 0 .6.4.8 1.2 1.6 2 2 .2.1.4.1.6 0l.5-.4c.2-.1.4-.2.6-.1l1.6.7c.3.1.4.3.4.5v.5c0 .3 0 .5-.5.7-.6.3-1.8.4-3.3-.2-1.8-.8-3.4-2.4-4.2-4.2-.6-1.5-.5-2.7-.2-3.3Z" />
                          </svg>
                        ) : isGitHub ? (
                          <svg
                            viewBox="0 0 24 24"
                            className="h-4 w-4"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.4 5.4 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
                            <path d="M9 18c-4.51 2-5-2-7-2" />
                          </svg>
                        ) : isLinkedIn ? (
                          <svg
                            viewBox="0 0 24 24"
                            className="h-4 w-4"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
                            <rect x="2" y="9" width="4" height="12" />
                            <circle cx="4" cy="4" r="2" />
                          </svg>
                        ) : isInstagram ? (
                          <svg
                            viewBox="0 0 24 24"
                            className="h-4 w-4"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                            <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                            <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
                          </svg>
                        ) : isX ? (
                          <svg
                            viewBox="0 0 24 24"
                            className="h-4 w-4"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <path d="M4 4l11.7 16h4.3L8.3 4H4z" />
                            <path d="M4 20l6.8-6.8M13.2 10.8L20 4" />
                          </svg>
                        ) : isYouTube ? (
                          <svg
                            viewBox="0 0 24 24"
                            className="h-4 w-4"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <rect x="2" y="5" width="20" height="14" rx="4" />
                            <path d="m10 9 5 3-5 3V9z" />
                          </svg>
                        ) : isTikTok ? (
                          <svg
                            viewBox="0 0 24 24"
                            className="h-4 w-4"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5" />
                          </svg>
                        ) : isMail ? (
                          <svg
                            viewBox="0 0 24 24"
                            className="h-4 w-4"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <rect x="3" y="5" width="18" height="14" rx="2" />
                            <path d="m3 7 9 6 9-6" />
                          </svg>
                        ) : (
                          <Globe className="h-4 w-4" aria-hidden="true" />
                        )}
                      </a>
                    );
                  })}
                </nav>
              )}
            </div>
          </aside>

          {/* Right Flowing Narrative: Masked Manifesto + Numbered Biography */}
          <div className="lg:col-span-7 lg:col-start-6 flex flex-col gap-gutter-xl">
            <div className="flex flex-col gap-gutter-sm">
              <h1 className="sr-only">{t('about.title')}</h1>
              <div
                aria-hidden="true"
                className="font-display font-bold tracking-[-0.035em] leading-[0.95] text-ink text-[clamp(2.5rem,5.4vw,5.25rem)]"
              >
                <span className="block overflow-hidden pb-1">
                  <span className="about-mask-line block">{t('about.manifestoLine1')}</span>
                </span>
                <span className="block overflow-hidden pb-1">
                  <span className="about-mask-line block">{t('about.manifestoLine2')}</span>
                </span>
              </div>
            </div>

            <div className="flex flex-col border-t border-line">
              {bioParagraphs.map((paragraph: string, index: number) => (
                <div
                  key={index}
                  className="about-bio-item grid grid-cols-1 sm:grid-cols-12 gap-3 py-gutter-md border-b border-line items-baseline"
                >
                  <span className="sm:col-span-2 type-mono-sm text-gray-500">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <p className="sm:col-span-10 text-lg sm:text-xl leading-relaxed text-gray-700">
                    {paragraph}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 2. Dark Invert Experience Timeline (#0A0A0A / #141414) */}
      <section className="dark-surface about-exp-section bg-ink text-bg px-page-margin-mobile lg:px-page-margin py-gutter-xl lg:py-section">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-md items-start">
          <div className="lg:col-span-4 lg:sticky lg:top-28 flex flex-col gap-gutter-xs">
            <h2 className="type-headline-lg text-bg">{t('about.careerTimeline')}</h2>
            <span className="type-mono-sm text-gray-500 uppercase pt-2 tabular-nums">
              {t('about.rolesRecorded', { count: String(experiences.length).padStart(2, '0') })}
            </span>
          </div>

          <div className="lg:col-span-8 relative">
            {experiencesQuery.isLoading ? (
              <span className="type-mono-sm text-gray-500">{t('about.loadingExperience')}</span>
            ) : experiences.length === 0 ? (
              <span className="type-mono-sm text-gray-500">{t('about.emptyExperience')}</span>
            ) : (
              <div className="relative pl-gutter-md lg:pl-gutter-lg flex flex-col gap-gutter-lg">
                {/* Base Hairline + Scroll-Scrubbed Reading Line */}
                <div
                  aria-hidden="true"
                  className="absolute left-0 top-0 bottom-0 w-px bg-dark-outline"
                />
                <div
                  aria-hidden="true"
                  className="about-exp-rail absolute left-0 top-0 bottom-0 w-px bg-bg will-change-transform"
                />

                {experiences.map((exp: any, idx: number) => {
                  const isOpen = activeExpandedId === exp._id;
                  return (
                    <article
                      key={exp._id}
                      className="about-exp-item border-b border-dark-outline pb-gutter-md last:border-b-0"
                    >
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setExpandedId(isOpen ? '' : exp._id)}
                        className="w-full text-left grid grid-cols-1 md:grid-cols-12 gap-gutter-sm items-baseline group"
                      >
                        <span className="md:col-span-3 type-mono-sm uppercase text-gray-500">
                          {String(idx + 1).padStart(2, '0')} · {exp.periodLabel}
                        </span>
                        <span className="md:col-span-4 type-headline-md text-bg group-hover:text-gray-300 transition-colors">
                          {getLocalized(exp.role, i18n.language)}
                          {exp.company ? ` — ${exp.company}` : ''}
                        </span>
                        <span className="md:col-span-4 text-base text-gray-400">
                          {getLocalized(exp.summary, i18n.language)}
                        </span>
                        <span className="md:col-span-1 md:text-right type-mono-sm uppercase text-bg">
                          {isOpen ? '−' : '+'}
                        </span>
                      </button>

                      {isOpen && (
                        <div className="pt-gutter-sm md:grid md:grid-cols-12 md:gap-gutter-sm">
                          <div className="md:col-span-9 md:col-start-4 bg-ink-soft border border-dark-outline rounded p-gutter-md flex flex-col gap-2">
                            {getLocalized(exp.description, i18n.language) && (
                              <p className="text-base text-gray-300">{getLocalized(exp.description, i18n.language)}</p>
                            )}
                            {exp.stack?.length > 0 && (
                              <span className="type-mono-sm uppercase text-gray-500">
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

      {/* 3. Architectural Education Grid (Light #FAFAFA) */}
      <section className="px-page-margin-mobile lg:px-page-margin py-gutter-xl lg:py-section border-b border-line">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-md items-start">
          <div className="lg:col-span-4 flex flex-col gap-gutter-xs">
            <h2 className="type-headline-lg text-ink">{t('about.academicTitle')}</h2>
          </div>

          <div className="lg:col-span-8">
            {educationQuery.isLoading ? (
              <span className="type-mono-sm text-gray-500">{t('about.loadingEducation')}</span>
            ) : education.length === 0 ? (
              <span className="type-mono-sm text-gray-500">{t('about.emptyEducation')}</span>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 border-t border-line">
                {education.map((edu: any) => (
                  <article
                    key={edu._id}
                    className="about-edu-item py-gutter-md md:pr-gutter-md border-b border-line flex flex-col justify-between gap-gutter-sm"
                  >
                    <div className="flex flex-col gap-gutter-xs">
                      <span className="type-mono-sm uppercase text-gray-700">
                        {edu.periodLabel} · {edu.kind}
                      </span>
                      <h3 className="font-display text-lg font-semibold text-ink">
                        {getLocalized(edu.title, i18n.language)} — {edu.institution}
                      </h3>
                    </div>
                    {getLocalized(edu.description, i18n.language) && (
                      <p className="text-base text-gray-700">{getLocalized(edu.description, i18n.language)}</p>
                    )}
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 4. Architectural Tech Stack Grid (Light #FAFAFA) */}
      <section className="px-page-margin-mobile lg:px-page-margin py-gutter-xl lg:py-section">
        <div className="max-w-5xl mx-auto">
          <div className="flex flex-col items-center text-center gap-gutter-xs mb-gutter-lg">
            <h2 className="type-headline-lg text-ink">{t('about.toolsTitle')}</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 items-center gap-gutter-lg border-t border-line pt-gutter-lg">
            <div className="flex justify-center md:justify-end md:pr-10">
              <ToolMesh categories={meshCategories} accent="#0A0A0A" className="md:mx-0" />
            </div>

            <p className="text-base md:text-lg leading-relaxed text-gray-700 max-w-xl">
              {t('about.toolsDesc')}
            </p>
          </div>
        </div>
      </section>

      {/* 5. Music I work to */}
      <WorkMusicSection />
    </div>
  );
}
