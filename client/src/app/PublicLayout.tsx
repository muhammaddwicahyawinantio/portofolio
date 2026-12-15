import { useCallback, useEffect, useMemo, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useLenis } from '../lib/useLenis.js';
import { requestScrollTriggerRefresh } from '../lib/gsap.js';
import { useReducedMotion } from '../lib/reducedMotion.js';
import { normalizeLang, setAppLanguage } from '../lib/i18n.js';
import { useLandingProfile } from '../features/landing/api.js';
import { PageTransition } from '../components/ui/PageTransition.jsx';
import { Navbar } from './Navbar.jsx';
import { Footer } from './Footer.jsx';
import { MobileHomeButton } from './MobileHomeButton.jsx';
import { LanguageSwitch } from '../components/ui/LanguageSwitch.jsx';
import { ChatWidget } from '../features/chat/ChatWidget.jsx';
import { ChromeContext } from './chromeContext.js';

export function PublicLayout() {
  const reducedMotion = useReducedMotion();
  const { pathname } = useLocation();
  const { i18n } = useTranslation();
  const profileQuery = useLandingProfile();
  const idEnabled = profileQuery.data ? profileQuery.data.idEnabled !== false : false;

  useEffect(() => {
    if (!idEnabled && normalizeLang(i18n.language) !== 'en') {
      setAppLanguage('en');
    }
  }, [idEnabled, i18n.language]);

  useEffect(() => {
    requestScrollTriggerRefresh(120);
  }, [i18n.language]);
  // Scoped to pathname so navigating away from `/` and returning resets home chrome to hidden
  // without calling setState inside an effect.
  const [chromeState, setChromeState] = useState<{ path: string; visible: boolean }>({
    path: pathname,
    visible: false,
  });

  const isWorksRoute = pathname === '/works' || pathname.startsWith('/works/');
  useLenis({ disabled: reducedMotion || isWorksRoute });

  const setChromeVisible = useCallback(
    (next: boolean | ((prev: boolean) => boolean)) => {
      setChromeState((prev) => {
        const currentVisible = prev.path === pathname ? prev.visible : false;
        const resolved = typeof next === 'function' ? next(currentVisible) : next;
        return { path: pathname, visible: resolved };
      });
    },
    [pathname]
  );

  const homeChromeVisible = chromeState.path === pathname ? chromeState.visible : false;
  const chromeVisible = pathname === '/' ? homeChromeVisible || reducedMotion : true;

  const chromeContextValue = useMemo(
    () => ({ chromeVisible, setChromeVisible }),
    [chromeVisible, setChromeVisible]
  );

  return (
    <ChromeContext.Provider value={chromeContextValue}>
      <div className="min-h-screen flex flex-col bg-bg text-ink">
        <a href="#main-content" className="skip-link">
          Skip to content
        </a>
        <PageTransition />
        <Navbar visible={chromeVisible} showLanguageSwitch={idEnabled} />
        <main id="main-content" className="flex-1">
          <Outlet />
        </main>
        {!isWorksRoute && <Footer />}
        {idEnabled && !chromeVisible && pathname === '/' && <LanguageSwitch variant="hero-mini" />}
        {idEnabled && chromeVisible && <LanguageSwitch variant="floating" />}
        {chromeVisible && <MobileHomeButton />}
        {chromeVisible && <ChatWidget />}
      </div>
    </ChromeContext.Provider>
  );
}
