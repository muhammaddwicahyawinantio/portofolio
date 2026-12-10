import type { ComponentType } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import clsx from 'clsx';

export interface MinimalistHeroNavLink {
  label: string;
  href: string;
}

export interface MinimalistHeroSocialLink {
  label: string;
  href: string;
  icon: ComponentType<{ className?: string; 'aria-hidden'?: boolean | 'true' | 'false' }>;
}

export interface MinimalistHeroProps {
  logoText?: string;
  navLinks?: MinimalistHeroNavLink[];
  subtitle?: string;
  mainText: string;
  readMoreLink?: string;
  readMoreLabel?: string;
  primaryCta?: { label: string; href: string } | null;
  secondaryCta?: { label: string; href: string } | null;
  imageSrc?: string;
  imageAlt: string;
  overlayText: { part1: string; part2: string };
  socialLinks?: MinimalistHeroSocialLink[];
  locationText: string;
  showHeader?: boolean;
  animateEntrance?: boolean;
  exitProgress?: number;
  className?: string;
}

const DEFAULT_HERO_PORTRAIT_SVG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 440" fill="none">
      <circle cx="180" cy="148" r="56" fill="#0A0A0A"/>
      <path d="M76 420c8-92 52-146 104-146s96 54 104 146H76z" fill="#0A0A0A"/>
      <path d="M148 214h64v58c0 16-14 28-32 28s-32-12-32-28v-58z" fill="#141414"/>
    </svg>`
  );

function SocialIcon({ href, label, icon: Icon }: MinimalistHeroSocialLink) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      className="text-ink/60 transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-4"
    >
      <Icon className="h-5 w-5" aria-hidden="true" />
    </a>
  );
}

export function MinimalistHero({
  logoText = 'dc.',
  navLinks = [],
  subtitle = 'FULL-STACK DEVELOPER & GRAPHIC DESIGNER',
  mainText,
  readMoreLink = '/about',
  readMoreLabel = 'Read More',
  primaryCta = { label: 'SEE THE WORK', href: '#latest-works' },
  secondaryCta = { label: 'BOOK A CALL', href: '/contact?tab=booking' },
  imageSrc,
  imageAlt,
  overlayText,
  socialLinks = [],
  locationText,
  showHeader = false,
  animateEntrance = true,
  exitProgress = 0,
  className,
}: MinimalistHeroProps) {
  const initialState = animateEntrance ? undefined : false;
  const exitOpacity = Math.max(0, 1 - exitProgress * 1.4);
  const exitY = -exitProgress * 64;
  const exitStyle =
    exitProgress > 0
      ? { opacity: exitOpacity, transform: `translate3d(0, ${exitY}px, 0)` }
      : undefined;

  return (
    <div
      className={clsx(
        'relative flex h-screen w-full flex-col items-center justify-between overflow-hidden bg-bg px-page-margin-mobile py-8 font-sans md:px-12 md:py-12',
        showHeader ? '' : 'pt-24 md:pt-28',
        className
      )}
    >
      {showHeader && (
        <header className="z-30 flex w-full max-w-7xl items-center justify-between">
          <motion.div
            initial={initialState ?? { opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5 }}
            className="font-display text-xl font-bold tracking-wider text-ink"
          >
            {logoText}
          </motion.div>
          <div className="hidden items-center space-x-8 md:flex">
            {navLinks.map((link) => (
              <Link
                key={link.label}
                to={link.href}
                className="text-sm font-medium uppercase tracking-widest text-ink/60 transition-colors hover:text-ink"
              >
                {link.label}
              </Link>
            ))}
          </div>
          <div className="flex flex-col space-y-1.5 md:hidden" aria-hidden="true">
            <span className="block h-0.5 w-6 bg-ink" />
            <span className="block h-0.5 w-6 bg-ink" />
            <span className="block h-0.5 w-5 bg-ink" />
          </div>
        </header>
      )}

      {/* Main Content Area */}
      <div className="relative grid w-full max-w-7xl flex-grow grid-cols-1 items-center md:grid-cols-3">
        {/* Left Text Content (Layer 4) */}
        <motion.div
          data-parallax-layer="4"
          initial={initialState ?? { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.25 }}
          style={exitStyle}
          className="hero2-exit z-20 order-2 text-center md:order-1 md:text-left will-change-transform"
        >
          {subtitle && (
            <p className="mb-3 type-mono-sm uppercase tracking-widest text-gray-700">
              {subtitle}
            </p>
          )}
          <p className="mx-auto max-w-xs text-sm leading-relaxed text-ink/80 md:mx-0">
            {mainText}
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3 md:justify-start">
            {primaryCta && (
              <a
                href={primaryCta.href}
                className="inline-flex items-center px-4 py-2 rounded-full bg-ink text-bg type-mono-sm uppercase tracking-wider hover:bg-gray-700 transition-colors"
              >
                {primaryCta.label}
              </a>
            )}
            {secondaryCta && (
              <Link
                to={secondaryCta.href}
                className="inline-flex items-center px-4 py-2 rounded-full border border-ink text-ink type-mono-sm uppercase tracking-wider hover:bg-ink hover:text-bg transition-colors"
              >
                {secondaryCta.label}
              </Link>
            )}
            <Link
              to={readMoreLink}
              className="ml-1 inline-block text-sm font-medium text-ink underline decoration-from-font focus-visible:outline-2 focus-visible:outline-offset-4"
            >
              {readMoreLabel}
            </Link>
          </div>
        </motion.div>

        {/* Center Image with Monochrome Circle (Layers 2 & 3) */}
        <div className="relative order-1 flex h-full items-center justify-center md:order-2">
          <motion.div
            data-parallax-layer="2"
            initial={initialState ?? { scale: 0.85, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            className="hero2-exit absolute z-0 h-[300px] w-[300px] rounded-full bg-gray-200 md:h-[400px] md:w-[400px] lg:h-[500px] lg:w-[500px] will-change-transform"
            aria-hidden="true"
          />
          <motion.img
            data-parallax-layer="3"
            src={imageSrc || DEFAULT_HERO_PORTRAIT_SVG}
            alt={imageAlt}
            className="hero2-exit relative z-10 h-auto w-56 scale-150 object-cover grayscale contrast-105 md:w-64 lg:w-72 will-change-transform"
            initial={initialState ?? { opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1], delay: 0.1 }}
            onError={(e) => {
              const target = e.currentTarget;
              target.onerror = null;
              target.src = DEFAULT_HERO_PORTRAIT_SVG;
            }}
          />
        </div>

        {/* Right Text (Layer 3) */}
        <motion.div
          data-parallax-layer="3"
          initial={initialState ?? { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          style={exitStyle}
          className="hero2-exit z-20 order-3 flex items-center justify-center text-center md:justify-start md:text-left will-change-transform"
        >
          <h1
            aria-label={`${overlayText.part1} ${overlayText.part2}`}
            className="font-display text-7xl font-extrabold leading-[0.9] tracking-tight text-ink md:text-8xl lg:text-9xl"
          >
            {overlayText.part1}
            <br />
            {overlayText.part2}
          </h1>
        </motion.div>
      </div>

      {/* Footer Elements */}
      <div className="z-30 flex w-full max-w-7xl items-center justify-between">
        <motion.div
          initial={initialState ?? { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="flex items-center space-x-4"
        >
          {socialLinks.map((link, index) => (
            <SocialIcon key={link.label || index} href={link.href} label={link.label} icon={link.icon} />
          ))}
        </motion.div>
        <motion.div
          initial={initialState ?? { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.35 }}
          className="type-mono-sm uppercase text-ink/80"
        >
          {locationText}
        </motion.div>
      </div>
    </div>
  );
}
