import type { ProjectItem } from '../types/domain.ts';

function createMonochromePosterDataUri(indexLabel: string, categoryLabel: string, inverted = false): string {
  const bg = inverted ? '#141414' : '#F2F2F2';
  const line = inverted ? '#262626' : '#E6E6E6';
  const ink = inverted ? '#FAFAFA' : '#0A0A0A';
  const muted = '#8A8A8A';

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1000" viewBox="0 0 800 1000" fill="none">
    <rect width="800" height="1000" fill="${bg}"/>
    <line x1="0" y1="160" x2="800" y2="160" stroke="${line}" stroke-width="2"/>
    <line x1="0" y1="840" x2="800" y2="840" stroke="${line}" stroke-width="2"/>
    <line x1="120" y1="0" x2="120" y2="1000" stroke="${line}" stroke-width="2"/>
    <line x1="680" y1="0" x2="680" y2="1000" stroke="${line}" stroke-width="2"/>
    <rect x="180" y="260" width="440" height="480" stroke="${ink}" stroke-width="2"/>
    <line x1="180" y1="340" x2="620" y2="340" stroke="${line}" stroke-width="2"/>
    <rect x="228" y="400" width="260" height="28" fill="${ink}"/>
    <rect x="228" y="450" width="180" height="14" fill="${muted}"/>
    <rect x="228" y="520" width="344" height="164" stroke="${line}" stroke-width="2"/>
    <text x="180" y="232" fill="${muted}" font-family="monospace" font-size="22" letter-spacing="3">${indexLabel} / ${categoryLabel}</text>
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

/**
 * Fallback static slots matching the MongoDB Project model shape (`ProjectItem`).
 * Used only while the database has zero published featured projects so the 01–05
 * coverflow showcase maintains stable layout dimensions and zero fake client names.
 *
 * TODO: Populate real published projects via Admin Dashboard (`/admin/projects`) or MongoDB seed
 * so `GET /api/projects?featured=true&limit=5` always serves live database records.
 */
export const FALLBACK_LATEST_PROJECTS: ProjectItem[] = [
  {
    _id: 'fallback-project-01',
    title: 'Full-Stack Web Application',
    slug: '',
    summary: 'End-to-end TypeScript architecture with REST APIs, authentication, and Swiss grid UI.',
    category: 'web-app',
    year: 2026,
    featured: true,
    stack: ['React', 'Node.js', 'MongoDB'],
    cover: {
      _id: 'fallback-cover-01',
      url: createMonochromePosterDataUri('01', 'WEB-APP', false),
      alt: 'Monochrome wireframe preview for Full-Stack Web Application',
    },
  },
  {
    _id: 'fallback-project-02',
    title: 'Swiss Editorial Design System',
    slug: '',
    summary: 'Token-driven monochrome component library and fluid typographic scale.',
    category: 'design-system',
    year: 2026,
    featured: true,
    stack: ['TypeScript', 'Tailwind CSS'],
    cover: {
      _id: 'fallback-cover-02',
      url: createMonochromePosterDataUri('02', 'DESIGN-SYSTEM', true),
      alt: 'Monochrome wireframe preview for Swiss Editorial Design System',
    },
  },
  {
    _id: 'fallback-project-03',
    title: 'Interactive 3D WebGL Study',
    slug: '',
    summary: 'Real-time Three.js scene choreography synchronized with scroll timelines.',
    category: '3d',
    year: 2026,
    featured: true,
    stack: ['Three.js', 'GSAP', 'WebGL'],
    cover: {
      _id: 'fallback-cover-03',
      url: createMonochromePosterDataUri('03', '3D-WEBGL', false),
      alt: 'Monochrome wireframe preview for Interactive 3D WebGL Study',
    },
  },
  {
    _id: 'fallback-project-04',
    title: 'Operations Dashboard Suite',
    slug: '',
    summary: 'Role-based management console with structured validation and real-time workflows.',
    category: 'dashboard',
    year: 2025,
    featured: true,
    stack: ['Laravel', 'Livewire', 'MySQL'],
    cover: {
      _id: 'fallback-cover-04',
      url: createMonochromePosterDataUri('04', 'DASHBOARD', true),
      alt: 'Monochrome wireframe preview for Operations Dashboard Suite',
    },
  },
  {
    _id: 'fallback-project-05',
    title: 'Kinetic Landing Choreography',
    slug: '',
    summary: 'Scroll-scrubbed editorial storytelling built for 60fps desktop and mobile.',
    category: 'landing',
    year: 2025,
    featured: true,
    stack: ['React', 'GSAP', 'Lenis'],
    cover: {
      _id: 'fallback-cover-05',
      url: createMonochromePosterDataUri('05', 'LANDING', false),
      alt: 'Monochrome wireframe preview for Kinetic Landing Choreography',
    },
  },
];
