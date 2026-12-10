import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import clsx from 'clsx';
import { gsap, ScrollTrigger, useGSAP } from '../lib/gsap.js';
import { useReducedMotion } from '../lib/reducedMotion.js';
import { setSmoothScrollPaused } from '../lib/useLenis.js';
import { EASINGS } from '../constants/motion.js';
import { useNavbarReveal } from './useNavbarReveal.js';
import {
  CreativeMegaMenu,
  type CreativeMegaMenuItem,
} from '../components/ui/creative-mega-menu.jsx';

const CREATIVE_ITEMS: CreativeMegaMenuItem[] = [
  {
    num: '01',
    title: 'Game',
    path: '/creative/game',
    subtitle: '1-BIT VECTOR DODGE MINI-GAME',
    tech: 'HTML5 CANVAS · 60FPS PHYSICS',
    image: '/creative-game-preview.webp',
    imageAlt: '1-Bit Vector Dodge Canvas Mini-Game preview',
  },
  {
    num: '02',
    title: '3D',
    path: '/creative/3d',
    subtitle: 'INTERACTIVE MONOCHROME SCULPT',
    tech: 'THREE.JS · PBR GEOMETRY',
    image: '/creative-3d-preview.webp',
    imageAlt: 'Interactive Monochrome 3D Sculpt preview',
  },
];

const OVERLAY_LINKS = [
  { index: '01', label: 'Works', to: '/works' },
  { index: '02', label: 'About', to: '/about' },
  { index: '03', label: 'Contact', to: '/contact' },
  { index: '04', label: 'Book a call', to: '/contact?tab=booking' },
];

function KineticLabel({ label }: { label: string }) {
  return (
    <span className="relative inline-flex flex-col h-5 overflow-hidden leading-5">
      <span className="block h-5 leading-5 shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.76,0,0.24,1)] group-hover:-translate-y-full">
        {label}
      </span>
      <span
        aria-hidden="true"
        className="block h-5 leading-5 shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.76,0,0.24,1)] group-hover:-translate-y-full"
      >
        {label}
      </span>
    </span>
  );
}

export function Navbar({ visible = true }: { visible?: boolean }) {
  const [creativeOpen, setCreativeOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [overDark, setOverDark] = useState(false);

  const headerRef = useRef<HTMLElement | null>(null);
  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const hoverTimerRef = useRef<number | null>(null);

  const { pathname } = useLocation();
  const reducedMotion = useReducedMotion();

  const isHome = pathname === '/';
  const isCreativeActive = pathname.startsWith('/creative');
  const isDarkInk = isHome && overDark && !mobileOpen;

  useNavbarReveal({
    headerRef,
    isHome,
    visible,
    reducedMotion,
  });

  // Adapt floating text color when scrolling over dark-surface sections (#latest-works)
  useGSAP(
    () => {
      if (!isHome) {
        setOverDark(false);
        return undefined;
      }

      const darkTarget = document.getElementById('latest-works');
      if (!darkTarget) return undefined;

      const st = ScrollTrigger.create({
        trigger: darkTarget,
        start: 'top 44px',
        end: 'bottom 44px',
        onEnter: () => setOverDark(true),
        onLeave: () => setOverDark(false),
        onEnterBack: () => setOverDark(true),
        onLeaveBack: () => setOverDark(false),
      });

      return () => {
        st.kill();
        setOverDark(false);
      };
    },
    { dependencies: [isHome, pathname] }
  );

  // Staggered editorial reveal for fullscreen menu overlay
  useGSAP(
    () => {
      const overlay = overlayRef.current;
      if (!overlay || !mobileOpen) return undefined;

      const items = overlay.querySelectorAll<HTMLElement>('[data-overlay-item]');
      if (reducedMotion) {
        gsap.set(overlay, { opacity: 1, yPercent: 0 });
        gsap.set(items, { opacity: 1, y: 0 });
        return undefined;
      }

      gsap.fromTo(
        overlay,
        { yPercent: -100, opacity: 1 },
        { yPercent: 0, opacity: 1, duration: 0.55, ease: EASINGS.heavyOut }
      );
      gsap.fromTo(
        items,
        { y: 28, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.45,
          stagger: 0.055,
          ease: EASINGS.heavyOut,
          delay: 0.16,
        }
      );

      return undefined;
    },
    { scope: overlayRef, dependencies: [mobileOpen, reducedMotion] }
  );

  // Pause Lenis smooth scrolling while fullscreen menu overlay is open
  useEffect(() => {
    setSmoothScrollPaused(mobileOpen);
    return () => {
      setSmoothScrollPaused(false);
    };
  }, [mobileOpen]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setCreativeOpen(false);
        setMobileOpen(false);
      }
    }

    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setCreativeOpen(false);
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const openCreativeMenu = () => {
    if (hoverTimerRef.current) {
      window.clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
    setCreativeOpen(true);
  };

  const scheduleCloseCreativeMenu = () => {
    if (hoverTimerRef.current) window.clearTimeout(hoverTimerRef.current);
    hoverTimerRef.current = window.setTimeout(() => {
      setCreativeOpen(false);
    }, 140);
  };

  const closeMenus = () => {
    if (hoverTimerRef.current) {
      window.clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
    setCreativeOpen(false);
    setMobileOpen(false);
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    clsx(
      'group relative inline-flex items-center text-xs font-medium uppercase tracking-[0.16em] transition-colors duration-200',
      isDarkInk
        ? isActive
          ? 'text-bg'
          : 'text-bg/70 hover:text-bg'
        : isActive
          ? 'text-ink'
          : 'text-ink/65 hover:text-ink'
    );

  const lineColor = mobileOpen ? 'bg-bg' : isDarkInk ? 'bg-bg' : 'bg-ink';

  return (
    <>
      <header
        ref={headerRef}
        aria-hidden={isHome ? !visible : false}
        inert={isHome && !visible ? true : undefined}
        className={clsx(
          isHome ? 'fixed top-0 inset-x-0' : 'sticky top-0',
          'z-50 bg-transparent will-change-transform pointer-events-none',
          isHome && !visible ? 'invisible' : 'visible'
        )}
      >
        <div
          className={clsx(
            'mx-auto w-full max-w-7xl px-page-margin-mobile lg:px-12 h-20 flex items-center justify-between gap-gutter-md',
            isHome && !visible ? 'pointer-events-none' : 'pointer-events-auto'
          )}
        >
          <Link
            to="/"
            data-nav-item
            onClick={closeMenus}
            tabIndex={!isHome || visible ? undefined : -1}
            className={clsx(
              'group inline-flex items-center gap-2.5 focus-visible:outline-2 focus-visible:outline-offset-4 transition-colors duration-200',
              mobileOpen ? 'text-bg' : isDarkInk ? 'text-bg' : 'text-ink'
            )}
          >
            <img
              src="/logo.webp"
              alt=""
              width={32}
              height={32}
              className={clsx(
                'h-8 w-8 rounded-full object-cover border transition-colors duration-200',
                mobileOpen || isDarkInk ? 'border-bg/30' : 'border-line'
              )}
            />
            <span className="font-display text-lg font-bold tracking-wider">dc.</span>
          </Link>

          <nav aria-label="Primary" className="flex items-center gap-8">
            <div className="hidden md:flex items-center gap-8">
              <NavLink
                to="/works"
                data-nav-item
                onClick={closeMenus}
                tabIndex={!isHome || visible ? undefined : -1}
                className={navLinkClass}
              >
                <KineticLabel label="WORKS" />
              </NavLink>
              <NavLink
                to="/about"
                data-nav-item
                onClick={closeMenus}
                tabIndex={!isHome || visible ? undefined : -1}
                className={navLinkClass}
              >
                <KineticLabel label="ABOUT" />
              </NavLink>

              <div
                ref={dropdownRef}
                data-nav-item
                className="relative"
                onMouseEnter={openCreativeMenu}
                onMouseLeave={scheduleCloseCreativeMenu}
              >
                <button
                  type="button"
                  aria-expanded={creativeOpen}
                  aria-controls="creative-menu"
                  aria-haspopup="menu"
                  tabIndex={!isHome || visible ? undefined : -1}
                  onClick={() => setCreativeOpen((prev) => !prev)}
                  className={clsx(
                    'group inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.16em] transition-colors duration-200',
                    isDarkInk
                      ? creativeOpen || isCreativeActive
                        ? 'text-bg'
                        : 'text-bg/70 hover:text-bg'
                      : creativeOpen || isCreativeActive
                        ? 'text-ink'
                        : 'text-ink/65 hover:text-ink'
                  )}
                >
                  <KineticLabel label="CREATIVE" />
                  <span aria-hidden="true" className="type-mono-sm text-[10px]">
                    {creativeOpen ? '▴' : '▾'}
                  </span>
                </button>

                {creativeOpen && (
                  <CreativeMegaMenu
                    items={CREATIVE_ITEMS}
                    onSelect={closeMenus}
                    darkSurface={isDarkInk}
                  />
                )}
              </div>

              <NavLink
                to="/contact"
                data-nav-item
                onClick={closeMenus}
                tabIndex={!isHome || visible ? undefined : -1}
                className={navLinkClass}
              >
                <KineticLabel label="CONTACT" />
              </NavLink>

              <Link
                to="/contact?tab=booking"
                data-nav-item
                onClick={closeMenus}
                tabIndex={!isHome || visible ? undefined : -1}
                className={clsx(
                  'group inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.16em] transition-colors duration-200',
                  isDarkInk ? 'text-bg hover:text-bg/75' : 'text-ink hover:text-ink/70'
                )}
              >
                <KineticLabel label="BOOK A CALL" />
                <span
                  aria-hidden="true"
                  className="text-xs transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                >
                  ↗
                </span>
              </Link>
            </div>

            <button
              type="button"
              data-nav-item
              aria-expanded={mobileOpen}
              aria-controls="mobile-nav-drawer"
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              tabIndex={!isHome || visible ? undefined : -1}
              onClick={() => setMobileOpen((prev) => !prev)}
              className={clsx(
                'md:hidden inline-flex items-center gap-3 p-2 -mr-2 focus-visible:outline-2 focus-visible:outline-offset-4 transition-colors duration-200',
                mobileOpen ? 'text-bg' : isDarkInk ? 'text-bg' : 'text-ink'
              )}
            >
              <span className="type-mono-sm text-[11px] uppercase tracking-[0.18em]">
                {mobileOpen ? 'CLOSE' : 'MENU'}
              </span>
              <span className="relative flex flex-col justify-center w-6 h-4" aria-hidden="true">
                <span
                  className={clsx(
                    'block h-[1.5px] w-6 transition-transform duration-300 ease-[cubic-bezier(0.76,0,0.24,1)]',
                    lineColor,
                    mobileOpen ? 'translate-y-[0.75px] rotate-45' : '-translate-y-1'
                  )}
                />
                <span
                  className={clsx(
                    'block h-[1.5px] w-6 transition-transform duration-300 ease-[cubic-bezier(0.76,0,0.24,1)]',
                    lineColor,
                    mobileOpen ? '-translate-y-[0.75px] -rotate-45' : 'translate-y-1'
                  )}
                />
              </span>
            </button>
          </nav>
        </div>
      </header>

      {mobileOpen && (
        <div
          id="mobile-nav-drawer"
          ref={overlayRef}
          role="dialog"
          aria-modal="true"
          aria-label="Site navigation"
          className="md:hidden fixed inset-0 z-40 bg-ink text-bg flex flex-col justify-between px-page-margin-mobile pt-28 pb-10 overflow-y-auto"
        >
          <div className="flex flex-col gap-5">
            {OVERLAY_LINKS.slice(0, 2).map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                data-overlay-item
                onClick={closeMenus}
                className="group flex items-baseline gap-4 font-display text-4xl font-bold uppercase tracking-tight text-bg hover:translate-x-2 transition-transform duration-200"
              >
                <span className="type-mono-sm text-gray-500">{item.index}</span>
                <span>{item.label}</span>
              </NavLink>
            ))}

            <div data-overlay-item className="border-y border-dark-outline py-4 flex flex-col gap-3">
              <div className="flex items-baseline gap-4">
                <span className="type-mono-sm text-gray-500">03</span>
                <span className="type-mono-sm uppercase text-gray-400 tracking-widest">
                  Creative Lab
                </span>
              </div>
              <div className="pl-8 flex flex-col gap-2">
                {CREATIVE_ITEMS.map((item) => (
                  <Link
                    key={item.path}
                    to={item.path}
                    onClick={closeMenus}
                    className="flex items-center justify-between py-1.5 text-lg font-display font-semibold text-bg/90 hover:text-bg hover:translate-x-1.5 transition-transform duration-150"
                  >
                    <span>{item.title}</span>
                    <span className="type-mono-sm text-gray-400">{item.path} ↗</span>
                  </Link>
                ))}
              </div>
            </div>

            {OVERLAY_LINKS.slice(2).map((item) => (
              <Link
                key={item.to}
                to={item.to}
                data-overlay-item
                onClick={closeMenus}
                className="group flex items-baseline gap-4 font-display text-4xl font-bold uppercase tracking-tight text-bg hover:translate-x-2 transition-transform duration-200"
              >
                <span className="type-mono-sm text-gray-500">
                  {item.index === '03' ? '04' : '05'}
                </span>
                <span>{item.label}</span>
              </Link>
            ))}
          </div>

          <div
            data-overlay-item
            className="pt-6 border-t border-dark-outline flex items-center justify-between type-mono-sm text-gray-500 uppercase"
          >
            <span>Banjarmasin · ID</span>
            <span>ESC TO CLOSE</span>
          </div>
        </div>
      )}
    </>
  );
}
