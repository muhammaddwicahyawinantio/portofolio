import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import { PublicLayout } from './PublicLayout.jsx';
import { RoutePlaceholder } from './RoutePlaceholder.jsx';

const CreativeGamePage = lazy(() => import('../features/creative/CreativeGamePlaceholder.jsx'));
const Creative3DPage = lazy(() => import('../features/creative/Creative3DPlaceholder.jsx'));

function CreativeFallback() {
  return (
    <div className="min-h-screen bg-bg text-ink flex items-center justify-center">
      <span className="type-mono-sm uppercase text-gray-700">Loading creative module...</span>
    </div>
  );
}

export function AppRouter() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route
          path="/"
          element={
            <RoutePlaceholder
              index="00"
              label="PORTFOLIO — BANJARMASIN, ID"
              title="M. DWI CAHYA WINANTIO"
              description="Full Stack Developer — building fast, calm, motion-driven web experiences. Phase 0 foundation active."
              ctaTo="/works"
              ctaLabel="Explore works"
            />
          }
        />
        <Route
          path="/about"
          element={
            <RoutePlaceholder
              index="01"
              label="ABOUT"
              title="About"
              description="Biography, experience timeline, education, and tech stack — connected to API in Phase 4."
            />
          }
        />
        <Route
          path="/works"
          element={
            <RoutePlaceholder
              index="02"
              label="ARCHIVE"
              title="Works"
              description="Filterable editorial project archive — connected to API in Phase 4."
            />
          }
        />
        <Route
          path="/works/:slug"
          element={
            <RoutePlaceholder
              index="02"
              label="CASE STUDY"
              title="Project Detail"
              description="Individual project showcase — connected to API in Phase 4."
              ctaTo="/works"
              ctaLabel="Back to works"
            />
          }
        />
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
          <Suspense fallback={<CreativeFallback />}>
            <CreativeGamePage />
          </Suspense>
        }
      />
      <Route
        path="/creative/3d"
        element={
          <Suspense fallback={<CreativeFallback />}>
            <Creative3DPage />
          </Suspense>
        }
      />

      <Route
        path="/admin/login"
        element={
          <RoutePlaceholder
            index="ADMIN"
            label="RESTRICTED AREA"
            title="Admin Sign In"
            description="Admin authentication — implemented in Phase 2."
            ctaTo="/"
            ctaLabel="Return to portfolio"
          />
        }
      />
      <Route
        path="/admin/*"
        element={
          <RoutePlaceholder
            index="ADMIN"
            label="DASHBOARD"
            title="Admin Dashboard"
            description="Full CRUD CMS modules — implemented in Phase 2."
            ctaTo="/admin/login"
            ctaLabel="Go to login"
          />
        }
      />
    </Routes>
  );
}
