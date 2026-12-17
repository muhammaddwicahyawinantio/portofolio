import { useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import HelixRibbonHero, { type HelixProject } from '../../../../components/ui/helix-ribbon-hero.js';
import { ScrollTrigger, useGSAP } from '../../../../lib/gsap.js';
import { useReducedMotion } from '../../../../lib/reducedMotion.js';
import { getLocalized } from '../../../../lib/i18n.js';
import { useChromeVisibility } from '../../../../app/chromeContext.js';
import { resolveApiUrl } from '../../../../lib/absolutize.js';
import { MACBOOK_INTRO } from '../../../../constants/motion.js';
import type { Profile, ProjectItem } from '../../../../types/domain.ts';

const FALLBACK_HELIX_IMAGES = [
  'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1518005020951-eccb494ad742?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1461749280684-dccba630e2f6?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=900&q=80',
];

const HERO_NAV_LINKS = [
  { label: 'Works', href: '/works' },
  { label: 'About', href: '/about' },
  { label: 'Creative', href: '/3d' },
  { label: 'Contact', href: '/contact' },
];

export interface HeroSectionProps {
  profile?: Profile;
  projects?: ProjectItem[];
}

export function HeroSection({ profile, projects = [] }: HeroSectionProps) {
  const { t, i18n } = useTranslation();
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const { setChromeVisible } = useChromeVisibility();
  const reducedMotion = useReducedMotion();
  const [canUse3D] = useState(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return false;
    const lowCores =
      typeof navigator !== 'undefined' &&
      navigator.hardwareConcurrency <= MACBOOK_INTRO.minHardwareCores;
    if (lowCores) return false;
    try {
      const canvas = document.createElement('canvas');
      return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'));
    } catch {
      return false;
    }
  });
  const overlapMacbook = canUse3D && !reducedMotion;

  useGSAP(
    () => {
      if (overlapMacbook) return undefined;
      const el = wrapperRef.current;
      if (!el) return undefined;

      const st = ScrollTrigger.create({
        trigger: el,
        start: 'top 80%',
        onEnter: () => setChromeVisible(true),
        onEnterBack: () => setChromeVisible(true),
        onLeaveBack: () => setChromeVisible(false),
      });

      return () => st.kill();
    },
    { scope: wrapperRef, dependencies: [overlapMacbook, setChromeVisible] }
  );

  const helixProjects = useMemo<HelixProject[]>(() => {
    const mapped = projects.slice(0, 12).map((project, index) => ({
      src:
        project.cover?.url ||
        FALLBACK_HELIX_IMAGES[index % FALLBACK_HELIX_IMAGES.length],
      title: getLocalized(project.title, i18n.language),
    }));

    if (mapped.length >= 12) return mapped;

    const padded = [...mapped];
    for (let i = mapped.length; i < 12; i++) {
      padded.push({
        src: FALLBACK_HELIX_IMAGES[i],
        title: `Archive ${String(i + 1).padStart(2, '0')}`,
      });
    }
    return padded;
  }, [projects, i18n.language]);

  const portraitUrl =
    profile?.heroImage?.url ||
    profile?.avatar?.url ||
    'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=640&q=80';

  const bioText = t('home.hero.bio');

  return (
    <div
      id="hero"
      ref={wrapperRef}
      className={
        overlapMacbook
          ? 'sticky top-0 z-0 -mt-[100svh] border-b border-line'
          : 'relative border-b border-line'
      }
    >
      <HelixRibbonHero
        heroOnly
        screens={1.4}
        headlineScale={0.9}
        typewriterBio
        greeting={t('home.hero.greeting')}
        name="M. DWI CAHYA WINANTIO"
        portrait={portraitUrl}
        portraitAlt={profile?.heroImage?.alt || profile?.fullName || 'M. Dwi Cahya Winantio'}
        projects={helixProjects}
        brand="dc."
        brandLogo="/logo.webp"
        showNav={false}
        links={HERO_NAV_LINKS}
        cta={{ label: t('home.hero.cta'), href: '/contact?tab=booking' }}
        secondaryCta={{ label: t('home.hero.secondaryCta'), href: '/works' }}
        cvCta={profile?.cvUrl ? { label: t('home.hero.openCv'), href: resolveApiUrl(profile.cvUrl) } : null}
        count={t('home.hero.count')}
        bio={bioText}
        scrollHint={t('home.hero.scrollHint')}
        background="#FAFAFA"
        foreground="#0A0A0A"
      />
    </div>
  );
}
