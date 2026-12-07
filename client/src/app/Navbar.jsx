import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import clsx from 'clsx';
import { Button } from '../components/ui/Button.jsx';

const CREATIVE_ITEMS = [
  {
    title: 'Game',
    path: '/creative/game',
    subtitle: '1-BIT VECTOR DODGE MINI-GAME',
  },
  {
    title: '3D',
    path: '/creative/3d',
    subtitle: 'INTERACTIVE MONOCHROME SCULPT',
  },
];

function navLinkClass({ isActive }) {
  return clsx(
    'text-sm font-medium px-3 py-1.5 rounded-full transition-colors duration-150 ease-[var(--ease-ui)]',
    isActive
      ? 'bg-ink text-bg'
      : 'text-ink hover:bg-ink hover:text-bg'
  );
}

export function Navbar() {
  const [creativeOpen, setCreativeOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const dropdownRef = useRef(null);
  const { pathname } = useLocation();

  const isCreativeActive = pathname.startsWith('/creative');

  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setCreativeOpen(false);
        setMobileOpen(false);
      }
    }

    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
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

  const closeMenus = () => {
    setCreativeOpen(false);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-bg border-b border-line">
      <div className="px-page-margin-mobile lg:px-page-margin h-20 flex items-center justify-between gap-gutter-md">
        <Link
          to="/"
          onClick={closeMenus}
          className="inline-flex items-center gap-3 focus-visible:outline-2 focus-visible:outline-offset-4"
        >
          <span className="font-display text-2xl font-semibold tracking-tight text-ink">DC</span>
          <span className="hidden sm:inline type-mono-sm uppercase text-gray-700">(2026)</span>
        </Link>

        <nav aria-label="Primary" className="flex items-center gap-gutter-sm lg:gap-gutter-lg">
          <div className="hidden md:flex items-center gap-gutter-lg">
            <NavLink to="/works" onClick={closeMenus} className={navLinkClass}>
              Works
            </NavLink>
            <NavLink to="/about" onClick={closeMenus} className={navLinkClass}>
              About
            </NavLink>

            <div ref={dropdownRef} className="relative">
              <button
                type="button"
                aria-expanded={creativeOpen}
                aria-controls="creative-menu"
                aria-haspopup="menu"
                onClick={() => setCreativeOpen((prev) => !prev)}
                className={clsx(
                  'inline-flex items-center gap-1 text-sm font-medium px-3 py-1.5 rounded-full transition-colors duration-150 ease-[var(--ease-ui)]',
                  creativeOpen || isCreativeActive
                    ? 'bg-ink text-bg'
                    : 'text-ink hover:bg-ink hover:text-bg'
                )}
              >
                <span>Creative</span>
                <span aria-hidden="true" className="type-mono-sm">
                  {creativeOpen ? '▴' : '▾'}
                </span>
              </button>

              {creativeOpen && (
                <div
                  id="creative-menu"
                  role="menu"
                  className="absolute right-0 mt-3 w-80 bg-surface border border-line rounded p-2 z-50 flex flex-col gap-1"
                >
                  {CREATIVE_ITEMS.map((item, idx) => (
                    <div key={item.path}>
                      {idx > 0 && <div className="h-px bg-line mx-2 my-1" aria-hidden="true" />}
                      <Link
                        to={item.path}
                        role="menuitem"
                        onClick={closeMenus}
                        className="group flex items-start justify-between gap-4 px-3.5 py-3 rounded-sm text-ink hover:bg-ink hover:text-bg transition-colors duration-150 ease-[var(--ease-ui)]"
                      >
                        <div className="flex flex-col gap-1">
                          <div className="flex items-baseline gap-2">
                            <span className="font-display text-sm font-semibold">{item.title}</span>
                            <span className="type-mono-sm text-gray-700 group-hover:text-bg">
                              {item.path}
                            </span>
                          </div>
                          <span className="type-mono-sm uppercase text-gray-700 group-hover:text-bg">
                            {item.subtitle}
                          </span>
                        </div>
                        <span aria-hidden="true" className="type-mono-sm pt-0.5">
                          ↗
                        </span>
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <NavLink to="/contact" onClick={closeMenus} className={navLinkClass}>
              Contact
            </NavLink>
          </div>

          <Button to="/contact?tab=booking" onClick={closeMenus} size="md">
            Book a call
          </Button>

          <button
            type="button"
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center px-3.5 py-2 rounded-full border border-line bg-surface text-ink type-mono-sm uppercase hover:bg-ink hover:text-bg transition-colors duration-150"
          >
            {mobileOpen ? 'Close' : 'Menu'}
          </button>
        </nav>
      </div>

      {mobileOpen && (
        <div
          id="mobile-nav-drawer"
          className="md:hidden border-t border-line bg-bg px-page-margin-mobile py-gutter-md flex flex-col gap-3"
        >
          <NavLink to="/works" onClick={closeMenus} className={navLinkClass}>
            Works
          </NavLink>
          <NavLink to="/about" onClick={closeMenus} className={navLinkClass}>
            About
          </NavLink>
          <div className="border-y border-line py-3 flex flex-col gap-2">
            <span className="type-mono-sm uppercase text-gray-500 px-3">Creative</span>
            {CREATIVE_ITEMS.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                onClick={closeMenus}
                className="flex items-center justify-between px-3 py-2 rounded-sm text-sm font-medium text-ink hover:bg-ink hover:text-bg"
              >
                <span>{item.title}</span>
                <span className="type-mono-sm">{item.path} ↗</span>
              </Link>
            ))}
          </div>
          <NavLink to="/contact" onClick={closeMenus} className={navLinkClass}>
            Contact
          </NavLink>
        </div>
      )}
    </header>
  );
}
