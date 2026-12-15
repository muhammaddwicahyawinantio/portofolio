import { useLayoutEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { gsap, ScrollTrigger } from '../lib/gsap.js';
import { useReducedMotion } from '../lib/reducedMotion.js';
import { LanguageSwitch } from '../components/ui/LanguageSwitch.jsx';
import './Navbar.css';

const COLLAPSE_AFTER = 150;
const EXPAND_BY = 80;
const REVEAL_GRACE = 120;
const CIRCLE_SIZE = 48;

export function Navbar({
  visible = true,
  showLanguageSwitch = true,
}: {
  visible?: boolean;
  showLanguageSwitch?: boolean;
}) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isSubOpen, setIsSubOpen] = useState(false);
  const [heroHidden, setHeroHidden] = useState(() =>
    typeof document !== 'undefined' ? Boolean(document.getElementById('macbook-hero')) : false
  );

  const navRef = useRef<HTMLElement | null>(null);
  const logoRef = useRef<HTMLAnchorElement | null>(null);
  const itemsWrapRef = useRef<HTMLDivElement | null>(null);
  const menuIconRef = useRef<HTMLDivElement | null>(null);
  const creativeLinkRef = useRef<HTMLAnchorElement | null>(null);
  const subRef = useRef<HTMLUListElement | null>(null);

  const visibleRef = useRef(visible);
  const heroHiddenRef = useRef(heroHidden);

  const { pathname } = useLocation();
  const { t } = useTranslation();
  const reducedMotion = useReducedMotion();
  const isCreativeActive =
    pathname.startsWith('/creative') || pathname.startsWith('/3d') || pathname.startsWith('/game');
  const effectivelyHidden = !visible || heroHidden;

  useLayoutEffect(() => {
    const nav = navRef.current;
    const logo = logoRef.current;
    const itemsWrap = itemsWrapRef.current;
    const menuIcon = menuIconRef.current;
    const cre = creativeLinkRef.current;
    const sub = subRef.current;
    if (!nav || !logo || !itemsWrap || !menuIcon || !cre || !sub) return undefined;

    const items = Array.from(itemsWrap.querySelectorAll<HTMLElement>('.nv-item'));
    const rm =
      reducedMotion ||
      (typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches);

    let expanded = true;
    let lastY = window.scrollY;
    let collapseY = 0;
    let revealOriginY = 0;
    let activeHeroHidden = false;
    let tl: gsap.core.Timeline | null = null;
    let hideTimer: ReturnType<typeof setTimeout> | null = null;

    const getNaturalWidth = () => {
      const cur = nav.style.width;
      nav.style.width = 'auto';
      const w = nav.offsetWidth;
      nav.style.width = cur;
      return w;
    };

    const showSub = () => {
      if (!expanded || activeHeroHidden || !visibleRef.current) return;
      if (hideTimer) {
        clearTimeout(hideTimer);
        hideTimer = null;
      }
      const r = cre.getBoundingClientRect();
      const n = nav.getBoundingClientRect();
      sub.style.left = `${Math.max(8, r.left - 12)}px`;
      sub.style.top = `${n.bottom + 8}px`;
      sub.classList.add('on');
      setIsSubOpen(true);
    };

    const hideSub = (now = false) => {
      if (hideTimer) {
        clearTimeout(hideTimer);
        hideTimer = null;
      }
      if (now) {
        sub.classList.remove('on');
        setIsSubOpen(false);
      } else {
        hideTimer = setTimeout(() => {
          sub.classList.remove('on');
          setIsSubOpen(false);
        }, 160);
      }
    };

    const apply = (exp: boolean, instant = false) => {
      expanded = exp;
      nav.classList.toggle('is-collapsed', !exp);
      setIsCollapsed(!exp);
      if (!exp) hideSub(true);

      const d = instant || rm ? 0 : 1;
      tl?.kill();
      tl = gsap.timeline({ defaults: { overwrite: 'auto' } });
      gsap.set(nav, { scale: 1 });

      if (exp) {
        const w = getNaturalWidth();
        tl.to(
          nav,
          {
            width: w,
            duration: 0.8 * d,
            ease: 'back.out(1.1)',
            onComplete: () => {
              nav.style.width = 'auto';
            },
          },
          0
        )
          .to(menuIcon, { autoAlpha: 0, scale: 0.8, duration: 0.2 * d, ease: 'power2.out' }, 0)
          .to(logo, { autoAlpha: 1, x: 0, rotate: 0, duration: 0.6 * d, ease: 'back.out(1.6)' }, 0.2 * d)
          .to(
            items,
            {
              autoAlpha: 1,
              x: 0,
              scale: 1,
              duration: 0.55 * d,
              ease: 'back.out(1.4)',
              stagger: 0.07 * d,
            },
            0.2 * d
          );
      } else {
        tl.to(
          items,
          {
            autoAlpha: 0,
            x: -20,
            scale: 0.95,
            duration: 0.2 * d,
            ease: 'power2.in',
            stagger: { each: 0.05 * d, from: 'end' },
          },
          0
        )
          .to(logo, { autoAlpha: 0, x: -25, rotate: -180, duration: 0.3 * d, ease: 'power2.in' }, 0)
          .to(nav, { width: CIRCLE_SIZE, duration: 0.65 * d, ease: 'power3.inOut' }, 0.28 * d)
          .fromTo(
            menuIcon,
            { scale: 0.8 },
            { autoAlpha: 1, scale: 1, duration: 0.5 * d, ease: 'back.out(2)' },
            0.45 * d
          );
      }

      if (!d) tl.progress(1);
    };

    const setNavbarVisibility = (show: boolean, animateEntrance = false) => {
      if (!show) {
        hideSub(true);
        if (rm || !animateEntrance) {
          gsap.set(nav, { autoAlpha: 0, y: -80 });
        } else {
          gsap.to(nav, {
            y: -80,
            autoAlpha: 0,
            duration: 0.35,
            ease: 'power2.in',
            overwrite: 'auto',
          });
        }
        apply(true, true);
        return;
      }

      if (rm) {
        gsap.set(nav, { autoAlpha: 1, y: 0 });
      } else if (animateEntrance) {
        gsap.fromTo(
          nav,
          { y: -80, opacity: 0, visibility: 'visible' },
          { y: 0, opacity: 1, duration: 0.9, ease: 'back.out(1.4)', overwrite: 'auto' }
        );
      } else {
        gsap.set(nav, { autoAlpha: 1, y: 0 });
      }
    };

    const ctx = gsap.context(() => {
      const heroEl = document.getElementById('macbook-hero');

      if (heroEl && !rm) {
        const updateHeroBound = (inHero: boolean, animateReveal: boolean) => {
          activeHeroHidden = inHero;
          heroHiddenRef.current = inHero;
          setHeroHidden(inHero);
          if (inHero) {
            setNavbarVisibility(false, false);
          } else {
            revealOriginY = window.scrollY;
            lastY = window.scrollY;
            apply(true, true);
            if (visibleRef.current) {
              setNavbarVisibility(true, animateReveal);
            }
          }
        };

        const heroTrigger = ScrollTrigger.create({
          trigger: heroEl,
          start: 'top 20px',
          end: 'bottom 105%',
          invalidateOnRefresh: true,
          onEnter: () => updateHeroBound(true, false),
          onLeave: () => updateHeroBound(false, true),
          onEnterBack: () => updateHeroBound(true, false),
          onLeaveBack: () => updateHeroBound(false, true),
        });

        updateHeroBound(heroTrigger.isActive || window.scrollY < 10, false);

        if (typeof document !== 'undefined' && 'fonts' in document) {
          void document.fonts.ready.then(() => {
            ScrollTrigger.refresh();
          });
        }
        ScrollTrigger.refresh();
      } else {
        activeHeroHidden = false;
        heroHiddenRef.current = false;
        setHeroHidden(false);
        revealOriginY = 0;

        if (!visibleRef.current) {
          gsap.set(nav, { autoAlpha: 0, y: -80 });
        } else {
          const shouldExpand = window.scrollY <= COLLAPSE_AFTER;
          apply(shouldExpand, true);
          if (!rm) {
            gsap.fromTo(
              nav,
              { y: -80, opacity: 0 },
              { y: 0, opacity: 1, duration: 0.9, ease: 'back.out(1.4)' }
            );
            if (shouldExpand) {
              gsap.from(items, {
                opacity: 0,
                x: -20,
                scale: 0.95,
                duration: 0.6,
                ease: 'back.out(1.4)',
                stagger: 0.07,
                delay: 0.35,
              });
            }
          } else {
            gsap.set(nav, { autoAlpha: 1, y: 0 });
          }
        }
      }

      ScrollTrigger.create({
        start: 0,
        end: 'max',
        onUpdate: (self) => {
          if (activeHeroHidden || !visibleRef.current) return;
          const y = self.scroll();
          const minCollapseY = heroEl ? revealOriginY + REVEAL_GRACE : COLLAPSE_AFTER;

          if (expanded && y > lastY && y > minCollapseY) {
            apply(false);
            collapseY = y;
          } else if (!expanded && y < lastY && collapseY - y > EXPAND_BY) {
            apply(true);
          }
          lastY = y;
        },
      });
    }, navRef);

    const onNavClick = (e: MouseEvent) => {
      if (!expanded && !activeHeroHidden && visibleRef.current) {
        e.preventDefault();
        apply(true);
      }
    };

    const onNavKeyDown = (e: KeyboardEvent) => {
      if (!expanded && !activeHeroHidden && visibleRef.current && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        apply(true);
      }
      if (e.key === 'Escape') {
        hideSub(true);
      }
    };

    const stopPropagation = (e: Event) => {
      e.stopPropagation();
    };

    const linkTargets: HTMLElement[] = [logo, ...items];
    linkTargets.forEach((a) => a.addEventListener('click', stopPropagation));

    const pop = (scale: number) => {
      if (!expanded && !rm && !activeHeroHidden && visibleRef.current) {
        gsap.to(nav, { scale, duration: 0.35, ease: 'back.out(2)', overwrite: 'auto' });
      }
    };

    const onEnter = () => pop(1.1);
    const onLeave = () => pop(1);
    const onDown = () => pop(0.95);
    const onUp = () => pop(1.1);

    let pointerOnCre = false;
    const onCrePointerDown = () => {
      pointerOnCre = true;
    };
    const onCreClick = (e: MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      pointerOnCre = false;
      if (sub.classList.contains('on')) {
        hideSub(true);
      } else {
        showSub();
      }
    };
    const onDocPointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (target && !cre.contains(target) && !sub.contains(target)) {
        hideSub(true);
      }
    };

    const onCreEnter = () => showSub();
    const onSubLeave = () => hideSub(false);
    const onCreFocus = () => {
      if (!pointerOnCre) showSub();
    };
    const onSubFocusIn = () => showSub();
    const onSubFocusOut = () => hideSub(false);

    nav.addEventListener('click', onNavClick);
    nav.addEventListener('keydown', onNavKeyDown);
    nav.addEventListener('pointerenter', onEnter);
    nav.addEventListener('pointerleave', onLeave);
    nav.addEventListener('pointerdown', onDown);
    nav.addEventListener('pointerup', onUp);

    cre.addEventListener('pointerdown', onCrePointerDown);
    cre.addEventListener('click', onCreClick);
    cre.addEventListener('mouseenter', onCreEnter);
    cre.addEventListener('mouseleave', onSubLeave);
    cre.addEventListener('focus', onCreFocus);
    sub.addEventListener('mouseenter', onCreEnter);
    sub.addEventListener('mouseleave', onSubLeave);
    sub.addEventListener('focusin', onSubFocusIn);
    sub.addEventListener('focusout', onSubFocusOut);
    document.addEventListener('pointerdown', onDocPointerDown);

    return () => {
      ctx.revert();
      tl?.kill();
      if (hideTimer) clearTimeout(hideTimer);
      linkTargets.forEach((a) => a.removeEventListener('click', stopPropagation));
      nav.removeEventListener('click', onNavClick);
      nav.removeEventListener('keydown', onNavKeyDown);
      nav.removeEventListener('pointerenter', onEnter);
      nav.removeEventListener('pointerleave', onLeave);
      nav.removeEventListener('pointerdown', onDown);
      nav.removeEventListener('pointerup', onUp);
      cre.removeEventListener('pointerdown', onCrePointerDown);
      cre.removeEventListener('click', onCreClick);
      cre.removeEventListener('mouseenter', onCreEnter);
      cre.removeEventListener('mouseleave', onSubLeave);
      cre.removeEventListener('focus', onCreFocus);
      sub.removeEventListener('mouseenter', onCreEnter);
      sub.removeEventListener('mouseleave', onSubLeave);
      sub.removeEventListener('focusin', onSubFocusIn);
      sub.removeEventListener('focusout', onSubFocusOut);
      document.removeEventListener('pointerdown', onDocPointerDown);
    };
  }, [pathname, reducedMotion, showLanguageSwitch]);

  // Sync external chrome visibility (e.g. AboutSection "The Process" pin hiding chrome)
  useLayoutEffect(() => {
    visibleRef.current = visible;
    const nav = navRef.current;
    if (!nav || heroHiddenRef.current) return;
    if (visible) {
      if (reducedMotion) {
        gsap.set(nav, { autoAlpha: 1, y: 0 });
      } else {
        gsap.to(nav, { y: 0, autoAlpha: 1, duration: 0.65, ease: 'back.out(1.4)', overwrite: 'auto' });
      }
    } else {
      subRef.current?.classList.remove('on');
      if (reducedMotion) {
        gsap.set(nav, { autoAlpha: 0, y: -80 });
      } else {
        gsap.to(nav, { y: -80, autoAlpha: 0, duration: 0.35, ease: 'power2.in', overwrite: 'auto' });
      }
    }
  }, [visible, reducedMotion]);

  const itemClass = ({ isActive }: { isActive: boolean }) =>
    `nv-item${isActive ? ' is-active' : ''}`;

  const subLinkClass = ({ isActive }: { isActive: boolean }) => (isActive ? 'is-active' : '');

  const closeSub = () => {
    subRef.current?.classList.remove('on');
    setIsSubOpen(false);
  };

  return (
    <div className="nv-wrap">
      <nav
        ref={navRef}
        id="nv"
        className={`nv${isCollapsed ? ' is-collapsed' : ''}${effectivelyHidden ? ' is-hidden-chrome' : ''}`}
        aria-label={isCollapsed ? t('common.openMenu') : 'Primary'}
        aria-expanded={isCollapsed ? false : undefined}
        aria-hidden={effectivelyHidden}
        role={isCollapsed ? 'button' : undefined}
        tabIndex={effectivelyHidden ? -1 : isCollapsed ? 0 : undefined}
        inert={effectivelyHidden ? true : undefined}
      >
        <Link
          ref={logoRef}
          className="nv-logo"
          to="/"
          aria-label={t('common.homeAria')}
          tabIndex={effectivelyHidden || isCollapsed ? -1 : undefined}
          onClick={closeSub}
        >
          <span className="nv-av">
            <img src="/logo.webp" alt="" width={32} height={32} />
          </span>
        </Link>

        <div ref={itemsWrapRef} className="nv-items" id="nvItems">
          <NavLink
            className={itemClass}
            to="/works"
            tabIndex={effectivelyHidden || isCollapsed ? -1 : undefined}
            onClick={closeSub}
          >
            {t('nav.works')}
          </NavLink>
          <NavLink
            className={itemClass}
            to="/about"
            tabIndex={effectivelyHidden || isCollapsed ? -1 : undefined}
            onClick={closeSub}
          >
            {t('nav.about')}
          </NavLink>
          <Link
            ref={creativeLinkRef}
            className={`nv-item${isCreativeActive ? ' is-active' : ''}`}
            id="nvCreative"
            to="/3d"
            aria-haspopup="true"
            aria-expanded={isSubOpen}
            aria-controls="nvSub"
            tabIndex={effectivelyHidden || isCollapsed ? -1 : undefined}
          >
            {t('nav.creative')}
            <span className="nv-caret" aria-hidden="true">
              ▾
            </span>
          </Link>
          <Link
            className="nv-item nv-cta"
            to="/contact?tab=booking"
            tabIndex={effectivelyHidden || isCollapsed ? -1 : undefined}
            onClick={closeSub}
          >
            {t('nav.bookCall')}
            <svg viewBox="0 0 12 12" width="10" height="10" aria-hidden="true">
              <path d="M2 10 10 2M4 2h6v6" fill="none" stroke="currentColor" strokeWidth="1.4" />
            </svg>
          </Link>
          {showLanguageSwitch && (
            <LanguageSwitch
              variant="inline"
              tabIndex={effectivelyHidden || isCollapsed ? -1 : undefined}
              className="nv-item !p-0.5 !tracking-normal"
            />
          )}
        </div>

        <div ref={menuIconRef} className="nv-menu" id="nvMenu" aria-hidden="true">
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          >
            <path d="M4 7h16M4 12h16M4 17h16" />
          </svg>
        </div>
      </nav>

      <ul ref={subRef} className="nv-sub" id="nvSub">
        <li>
          <NavLink
            className={subLinkClass}
            to="/game"
            tabIndex={effectivelyHidden || isCollapsed ? -1 : undefined}
            onClick={closeSub}
          >
            /game <span aria-hidden="true">↗</span>
          </NavLink>
        </li>
        <li>
          <NavLink
            className={subLinkClass}
            to="/3d"
            tabIndex={effectivelyHidden || isCollapsed ? -1 : undefined}
            onClick={closeSub}
          >
            /3d <span aria-hidden="true">↗</span>
          </NavLink>
        </li>
      </ul>
    </div>
  );
}
