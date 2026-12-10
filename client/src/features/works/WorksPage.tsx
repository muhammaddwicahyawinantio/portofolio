import { useState } from 'react';
import { Link } from 'react-router-dom';
import clsx from 'clsx';
import { Button } from '../../components/ui/Button.jsx';
import { usePublicProjects } from './api.js';

const CATEGORIES = [
  { key: 'all', label: 'All' },
  { key: 'web-app', label: 'Web App' },
  { key: 'landing', label: 'Landing' },
  { key: '3d', label: '3D' },
  { key: 'dashboard', label: 'Dashboard' },
];

function ProjectGridCard({ project, index, total }: { project: any; index: number; total: number }) {
  const stackText = (project.stack || []).slice(0, 3).join(' · ').toUpperCase();
  const num = String(index + 1).padStart(2, '0');
  const tot = String(total).padStart(2, '0');

  return (
    <article>
      <Link
        to={`/works/${project.slug}`}
        data-cursor="VIEW"
        className="group block bg-surface text-ink border border-line rounded overflow-hidden hover:border-ink transition-colors duration-150 ease-[var(--ease-ui)]"
      >
        <div className="relative w-full aspect-[16/10] bg-bg border-b border-line overflow-hidden">
          {project.cover?.url ? (
            <img
              src={project.cover.url}
              alt={project.cover.alt || project.title}
              loading="lazy"
              className="w-full h-full object-cover transition-transform duration-300 ease-[var(--ease-ui)] group-hover:scale-[1.03]"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center p-8">
              <span className="type-mono-sm uppercase text-gray-500">{project.category}</span>
            </div>
          )}
        </div>

        <div className="p-gutter-md flex flex-col gap-gutter-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="type-mono-sm uppercase text-gray-700 truncate">
              {num} / {tot}
              {stackText ? ` · ${stackText}` : ''}
            </span>
            <span className="type-mono-sm uppercase text-gray-700 shrink-0">({project.year})</span>
          </div>
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="type-headline-md text-ink transition-transform duration-150 ease-[var(--ease-ui)] group-hover:translate-x-2">
              {project.title}
            </h2>
            <span
              aria-hidden="true"
              className="type-mono-sm text-ink transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            >
              ↗
            </span>
          </div>
        </div>
      </Link>
    </article>
  );
}

export function WorksPage() {
  const [category, setCategory] = useState('all');
  const [viewMode, setViewMode] = useState('grid');
  const query = usePublicProjects(category);

  const projects: any[] = query.data || [];
  const leftColumn = projects.filter((_: any, i: number) => i % 2 === 0);
  const rightColumn = projects.filter((_: any, i: number) => i % 2 === 1);

  return (
    <div className="bg-bg text-ink">
      {/* Header + Filter Tabs + Grid/List Toggle */}
      <section className="px-page-margin-mobile lg:px-page-margin pt-gutter-xl pb-gutter-lg">
        <div className="flex flex-col gap-gutter-lg">
          <div className="flex flex-col gap-gutter-xs">
            <span className="type-mono-sm uppercase text-gray-700">ARCHIVE · SELECTED WORKS</span>
            <h1 className="type-display-ai text-ink tabular-nums">
              Works ({projects.length})
            </h1>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-gutter-md pb-gutter-sm border-b border-line">
            <div role="tablist" aria-label="Filter works by category" className="flex flex-wrap items-center gap-3">
              {CATEGORIES.map((cat, idx) => {
                const active = category === cat.key;
                return (
                  <div key={cat.key} className="inline-flex items-center gap-3">
                    {idx > 0 && (
                      <span aria-hidden="true" className="type-mono-sm text-gray-500">
                        /
                      </span>
                    )}
                    <button
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setCategory(cat.key)}
                      className={clsx(
                        'type-mono-sm uppercase pb-1 border-b-2 transition-colors duration-150',
                        active
                          ? 'text-ink border-ink'
                          : 'text-gray-700 border-transparent hover:text-ink'
                      )}
                    >
                      {cat.label}
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="inline-flex items-center gap-2" role="group" aria-label="View layout">
              <button
                type="button"
                aria-pressed={viewMode === 'grid'}
                onClick={() => setViewMode('grid')}
                className={clsx(
                  'px-3.5 py-1.5 rounded-full border type-mono-sm uppercase transition-colors duration-150',
                  viewMode === 'grid'
                    ? 'bg-ink text-bg border-ink'
                    : 'bg-surface text-ink border-line hover:bg-ink hover:text-bg hover:border-ink'
                )}
              >
                Grid
              </button>
              <button
                type="button"
                aria-pressed={viewMode === 'list'}
                onClick={() => setViewMode('list')}
                className={clsx(
                  'px-3.5 py-1.5 rounded-full border type-mono-sm uppercase transition-colors duration-150',
                  viewMode === 'list'
                    ? 'bg-ink text-bg border-ink'
                    : 'bg-surface text-ink border-line hover:bg-ink hover:text-bg hover:border-ink'
                )}
              >
                List
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="px-page-margin-mobile lg:px-page-margin pb-gutter-xl lg:pb-section border-b border-line">
        {query.isLoading ? (
          <div className="py-16 text-center type-mono-sm uppercase text-gray-500">
            LOADING ARCHIVE...
          </div>
        ) : projects.length === 0 ? (
          <div className="bg-surface border border-line rounded p-gutter-xl text-center flex flex-col items-center gap-3">
            <span className="type-mono-sm uppercase text-gray-500">EMPTY ARCHIVE</span>
            <p className="text-base text-gray-700 max-w-md">
              No published projects in this category yet.
            </p>
            {category !== 'all' && (
              <Button variant="secondary" size="sm" onClick={() => setCategory('all')}>
                Show all works
              </Button>
            )}
          </div>
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-md items-start">
            <div className="lg:col-span-6 flex flex-col gap-gutter-xl">
              {leftColumn.map((project: any, i: number) => (
                <ProjectGridCard
                  key={project._id}
                  project={project}
                  index={i * 2}
                  total={projects.length}
                />
              ))}
            </div>
            <div className="lg:col-span-6 lg:mt-16 flex flex-col gap-gutter-xl">
              {rightColumn.map((project: any, i: number) => (
                <ProjectGridCard
                  key={project._id}
                  project={project}
                  index={i * 2 + 1}
                  total={projects.length}
                />
              ))}
            </div>
          </div>
        ) : (
          <div className="divide-y divide-line border-y border-line">
            {projects.map((project: any, idx: number) => (
              <Link
                key={project._id}
                to={`/works/${project.slug}`}
                className="group py-5 grid grid-cols-1 md:grid-cols-12 gap-3 items-baseline hover:bg-surface px-3 -mx-3 transition-colors duration-150"
              >
                <span className="md:col-span-1 type-mono-sm text-gray-700">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <span className="md:col-span-5 type-headline-md text-ink group-hover:translate-x-2 transition-transform duration-150">
                  {project.title}
                </span>
                <span className="md:col-span-3 type-mono-sm uppercase text-gray-700">
                  {(project.stack || []).slice(0, 3).join(' · ') || project.category}
                </span>
                <span className="md:col-span-2 type-mono-sm uppercase text-gray-700">
                  ({project.year})
                </span>
                <span className="md:col-span-1 md:text-right type-mono-sm text-ink">↗</span>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* CTA Strip */}
      <section className="px-page-margin-mobile lg:px-page-margin py-gutter-xl bg-surface">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-gutter-md">
          <h2 className="type-headline-lg text-ink">Have a project in mind?</h2>
          <Button to="/contact?tab=booking" size="lg">
            <span>Book a call</span>
            <span aria-hidden="true" className="type-mono-sm">
              ↗
            </span>
          </Button>
        </div>
      </section>
    </div>
  );
}
