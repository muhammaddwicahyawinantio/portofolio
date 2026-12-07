import {
  FALLBACK_PROFILE,
  useFeaturedProjects,
  useLandingProfile,
  useMarqueeSkills,
} from './api.js';
import { Preloader } from './components/Preloader.jsx';
import { HeroSection } from './components/HeroSection.jsx';
import { ParallaxStatement } from './components/ParallaxStatement.jsx';
import { HorizontalProjects } from './components/HorizontalProjects.jsx';
import { LandingBottom } from './components/LandingBottom.jsx';

export function LandingPage() {
  const profileQuery = useLandingProfile();
  const projectsQuery = useFeaturedProjects();
  const skillsQuery = useMarqueeSkills();

  const profile = profileQuery.data || FALLBACK_PROFILE;
  const projects = projectsQuery.data || [];
  const skills = skillsQuery.data || [];

  return (
    <>
      <Preloader />
      <HeroSection profile={profile} />
      <ParallaxStatement projects={projects} />
      <HorizontalProjects projects={projects} />
      <LandingBottom profile={profile} skills={skills} />
    </>
  );
}
