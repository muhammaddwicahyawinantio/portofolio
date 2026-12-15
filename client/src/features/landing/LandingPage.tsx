import { useEffect } from 'react';
import { scheduleFontReadyRefresh } from '../../lib/gsap.js';
import {
  FALLBACK_PROFILE,
  useFeaturedProjects,
  useFeaturedWorks,
  useLandingProfile,
} from './api.js';
import { MacbookIntro } from './sections/MacbookIntro/index.jsx';
import { HeroSection } from './sections/HeroSection/index.jsx';
import { LatestWorks } from './sections/LatestWorks/index.jsx';
import { AboutSection } from './sections/AboutSection/index.jsx';
import { CreativeSection } from './sections/CreativeSection/index.jsx';

/**
 * Landing Page Sequence:
 * MacBook -> Hero (M. Dwi Cahya) -> Latest Works -> About -> Creative -> Footer
 */
export function LandingPage() {
  const profileQuery = useLandingProfile();
  const projectsQuery = useFeaturedProjects();
  const worksQuery = useFeaturedWorks();

  const profile = profileQuery.data || FALLBACK_PROFILE;
  const projects = projectsQuery.data || [];
  const works = worksQuery.data || [];

  useEffect(() => {
    scheduleFontReadyRefresh();
  }, []);

  return (
    <>
      <div className="relative">
        <MacbookIntro profile={profile} />
        <HeroSection profile={profile} projects={projects} />
      </div>
      <LatestWorks works={works} isLoading={worksQuery.isLoading} />
      <AboutSection profile={profile} />
      <CreativeSection />
    </>
  );
}
