import { useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { initSmoothScroll, destroySmoothScroll } from '../lib/motion.js';
import { useReducedMotion } from '../lib/reducedMotion.js';
import { PageTransition } from '../components/ui/PageTransition.jsx';
import { Navbar } from './Navbar.jsx';
import { Footer } from './Footer.jsx';
import { ChatWidget } from '../features/chat/ChatWidget.jsx';

export function PublicLayout() {
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (reducedMotion) {
      destroySmoothScroll();
      return undefined;
    }
    initSmoothScroll();
    return () => destroySmoothScroll();
  }, [reducedMotion]);

  return (
    <div className="min-h-screen flex flex-col bg-bg text-ink">
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      <PageTransition />
      <Navbar />
      <main id="main-content" className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <ChatWidget />
    </div>
  );
}
