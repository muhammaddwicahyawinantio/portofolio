import { lazy, Suspense, useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { trackPageView } from '../lib/analytics.js';
import { PublicLayout } from './PublicLayout.jsx';
import { RoutePlaceholder } from './RoutePlaceholder.jsx';
import { LandingPage } from '../features/landing/LandingPage.jsx';
import { AboutPage } from '../features/about/AboutPage.jsx';
import { WorksPage } from '../features/works/WorksPage.jsx';
import { ContactPage } from '../features/contact/ContactPage.jsx';

const ThreeDPage = lazy(() => import('../features/three-d/ThreeDPage.jsx'));
const GamePage = lazy(() => import('../features/game/GamePage.jsx'));
const AdminRoutes = lazy(() => import('../features/admin/AdminRoutes.jsx'));

function ModuleFallback() {
  const { t } = useTranslation();
  return (
    <div className="min-h-screen bg-bg text-ink flex items-center justify-center">
      <span className="type-mono-sm uppercase text-gray-700">{t('common.loadingModule')}</span>
    </div>
  );
}

function NotFoundRoute() {
  const { t } = useTranslation();
  return (
    <RoutePlaceholder
      index="404"
      label={t('errors.notFoundLabel')}
      title={t('errors.notFoundTitle')}
      description={t('errors.notFoundDesc')}
      ctaTo="/"
      ctaLabel={t('errors.returnHome')}
    />
  );
}

function AnalyticsRouteTracker() {
  const { pathname, search } = useLocation();
  useEffect(() => {
    trackPageView(pathname, search, document.title);
  }, [pathname, search]);
  return null;
}

export function AppRouter() {
  return (
    <>
      <AnalyticsRouteTracker />
      <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<LandingPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/works" element={<WorksPage />} />
        <Route path="/works/:slug" element={<WorksPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route
          path="/3d"
          element={
            <Suspense fallback={<ModuleFallback />}>
              <ThreeDPage />
            </Suspense>
          }
        />
        <Route
          path="/game"
          element={
            <Suspense fallback={<ModuleFallback />}>
              <GamePage />
            </Suspense>
          }
        />
        <Route path="/creative/3d" element={<Navigate to="/3d" replace />} />
        <Route path="/creative/game" element={<Navigate to="/game" replace />} />
        <Route path="*" element={<NotFoundRoute />} />
      </Route>

      <Route
        path="/admin/*"
        element={
          <Suspense fallback={<ModuleFallback />}>
            <AdminRoutes />
          </Suspense>
        }
      />
    </Routes>
    </>
  );
}
