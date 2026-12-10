import { useCallback, useMemo, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { useLenis } from '../lib/useLenis.js';
import { useReducedMotion } from '../lib/reducedMotion.js';
import { PageTransition } from '../components/ui/PageTransition.jsx';
import { Navbar } from './Navbar.jsx';
import { Footer } from './Footer.jsx';
import { ChatWidget } from '../features/chat/ChatWidget.jsx';
import { ChromeContext } from './chromeContext.js';

export function PublicLayout() {
  const reducedMotion = useReducedMotion();
  const { pathname } = useLocation();
  // Scoped to pathname so navigating away from `/` and returning resets home chrome to hidden
  // without calling setState inside an effect.
  const [chromeState, setChromeState] = useState<{ path: string; visible: boolean }>({
    path: pathname,
    visible: false,
  });

  useLenis({ disabled: reducedMotion });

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
        <Navbar visible={chromeVisible} />
        <main id="main-content" className="flex-1">
          <Outlet />
        </main>
        <Footer />
        {chromeVisible && <ChatWidget />}
      </div>
    </ChromeContext.Provider>
  );
}
