import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import { PublicLayout } from './PublicLayout.jsx';
import { RoutePlaceholder } from './RoutePlaceholder.jsx';
import { LandingPage } from '../features/landing/LandingPage.jsx';
import { AboutPage } from '../features/about/AboutPage.jsx';
import { WorksPage } from '../features/works/WorksPage.jsx';
import { ProjectDetailPage } from '../features/works/ProjectDetailPage.jsx';

const CreativeGamePage = lazy(() => import('../features/creative/CreativeGamePlaceholder.jsx'));
const Creative3DPage = lazy(() => import('../features/creative/Creative3DPlaceholder.jsx'));
const AdminRoutes = lazy(() => import('../features/admin/AdminRoutes.jsx'));

function ModuleFallback() {
  return (
    <div className="min-h-screen bg-bg text-ink flex items-center justify-center">
      <span className="type-mono-sm uppercase text-gray-700">Loading module...</span>
    </div>
  );
}

export function AppRouter() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<LandingPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/works" element={<WorksPage />} />
        <Route path="/works/:slug" element={<ProjectDetailPage />} />
        <Route
          path="/contact"
          element={
            <RoutePlaceholder
              index="03"
              label="CONTACT & BOOKING"
              title="Let's talk."
              description="Direct messaging and WITA timezone-aware 30-minute meeting booking — implemented in Phase 5."
            />
          }
        />
        <Route
          path="*"
          element={
            <RoutePlaceholder
              index="404"
              label="NOT FOUND"
              title="Page not found"
              description="The route you requested does not exist."
              ctaTo="/"
              ctaLabel="Return home"
            />
          }
        />
      </Route>

      <Route
        path="/creative/game"
        element={
          <Suspense fallback={<ModuleFallback />}>
            <CreativeGamePage />
          </Suspense>
        }
      />
      <Route
        path="/creative/3d"
        element={
          <Suspense fallback={<ModuleFallback />}>
            <Creative3DPage />
          </Suspense>
        }
      />

      <Route
        path="/admin/*"
        element={
          <Suspense fallback={<ModuleFallback />}>
            <AdminRoutes />
          </Suspense>
        }
      />
    </Routes>
  );
}
