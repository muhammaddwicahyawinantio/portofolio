import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { Home } from 'lucide-react';
import { useReducedMotion } from '../lib/reducedMotion.js';

const HOME_SHOW_SCROLL_Y = 420;

export function MobileHomeButton() {
  const { pathname } = useLocation();
  const { t } = useTranslation();
  const reducedMotion = useReducedMotion();
  const [scrolledHome, setScrolledHome] = useState(false);

  const isHome = pathname === '/';
  const isAdmin = pathname === '/admin' || pathname.startsWith('/admin/');

  useEffect(() => {
    if (!isHome) return undefined;

    const onScroll = () => {
      setScrolledHome(window.scrollY > HOME_SHOW_SCROLL_Y);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [isHome]);

  if (isAdmin) return null;

  const visible = !isHome || scrolledHome;

  return (
    <MotionConfig reducedMotion="user">
      <div className="fixed bottom-[calc(1.25rem+env(safe-area-inset-bottom,0px))] left-1/2 -translate-x-1/2 z-40 sm:hidden pointer-events-none">
        <AnimatePresence>
          {visible && (
            <motion.div
              key="mobile-home-btn"
              initial={{ opacity: 0, y: 16, scale: 0.92 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.92 }}
              transition={{ type: 'spring', stiffness: 380, damping: 28 }}
              whileTap={{ scale: 0.94 }}
              className="pointer-events-auto"
            >
              <Link
                to="/"
                aria-label={t('common.backToHome')}
                onClick={() => {
                  if (isHome) {
                    window.scrollTo({
                      top: 0,
                      behavior: reducedMotion ? 'auto' : 'smooth',
                    });
                  }
                }}
                className="group relative inline-flex items-center gap-2 rounded-full border border-line bg-surface/95 px-3.5 py-2 text-ink shadow-[0_8px_24px_rgba(10,10,10,0.12)] transition-colors hover:border-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/50 focus-visible:ring-offset-2"
              >
                <span className="relative flex h-6 w-6 items-center justify-center rounded-full bg-ink text-bg">
                  {!reducedMotion && (
                    <motion.span
                      aria-hidden="true"
                      className="absolute inset-0 rounded-full border border-ink"
                      animate={{ scale: [1, 1.45], opacity: [0.35, 0] }}
                      transition={{ duration: 2.2, repeat: Infinity, ease: 'easeOut' }}
                    />
                  )}
                  <Home className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <span className="type-mono-sm text-[10px] font-medium uppercase tracking-[0.14em]">
                  {t('common.homeLabel')}
                </span>
              </Link>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
