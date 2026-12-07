import { Link } from 'react-router-dom';

export default function Creative3DPlaceholder() {
  return (
    <div className="min-h-screen bg-bg text-ink flex flex-col justify-between p-gutter-md lg:p-gutter-lg">
      <header className="flex items-center justify-between gap-4">
        <Link
          to="/"
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-surface border border-line type-mono-sm uppercase text-ink hover:bg-ink hover:text-bg hover:border-ink transition-colors duration-150"
        >
          <span aria-hidden="true">←</span>
          <span>Back</span>
        </Link>
        <span className="type-mono-sm uppercase text-gray-700">01 / SCULPT STUDY (2026)</span>
      </header>
      <main className="flex-1 flex items-center justify-center py-gutter-lg">
        <div className="text-center flex flex-col gap-3 max-w-md">
          <h1 className="type-headline-lg text-ink">Sculpt Study</h1>
          <p className="text-base text-gray-700">
            Lazy-loaded Three.js WebGL playground — implementation scheduled in Phase 6.
          </p>
        </div>
      </main>
      <footer className="flex items-center justify-between type-mono-sm uppercase text-gray-700">
        <span>DRAG TO ROTATE</span>
        <span>THREE.JS · WEBGL2</span>
      </footer>
    </div>
  );
}
