import { Link, useParams } from 'react-router-dom';
import { Button } from '../../components/ui/Button.jsx';
import { useProjectBySlug } from './api.js';

export function ProjectDetailPage() {
  const { slug } = useParams();
  const query = useProjectBySlug(slug);

  if (query.isLoading) {
    return (
      <section className="px-page-margin-mobile lg:px-page-margin py-gutter-xl">
        <span className="type-mono-sm uppercase text-gray-500">LOADING CASE STUDY...</span>
      </section>
    );
  }

  if (query.isError || !query.data?.project) {
    return (
      <section className="px-page-margin-mobile lg:px-page-margin py-gutter-xl lg:py-section">
        <div className="flex flex-col gap-gutter-md max-w-2xl">
          <span className="type-mono-sm uppercase text-gray-700">404 / CASE STUDY NOT FOUND</span>
          <h1 className="type-display-lg text-ink">Project not found</h1>
          <p className="text-lg text-gray-700">
            This project may have been moved or is not published yet.
          </p>
          <div>
            <Button to="/works" size="md">
              ← Back to works
            </Button>
          </div>
        </div>
      </section>
    );
  }

  const { project, nextProject } = query.data;
  const contentBlocks = String(project.content || '')
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <article className="bg-bg text-ink">
      {/* Header */}
      <section className="px-page-margin-mobile lg:px-page-margin pt-gutter-xl pb-gutter-lg border-b border-line">
        <div className="flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between gap-4">
            <Link
              to="/works"
              className="type-mono-sm uppercase text-gray-700 hover:text-ink transition-colors"
            >
              ← ALL WORKS
            </Link>
            <span className="type-mono-sm uppercase text-gray-700">
              {project.category} · ({project.year})
            </span>
          </div>

          <h1 className="type-display-lg text-ink text-balance max-w-5xl">{project.title}</h1>
          <p className="text-xl text-gray-700 max-w-3xl">{project.summary}</p>

          {(project.links?.live || project.links?.repo) && (
            <div className="flex flex-wrap items-center gap-3 pt-2">
              {project.links.live && (
                <Button href={project.links.live} target="_blank" rel="noreferrer" size="md">
                  <span>Live site</span>
                  <span aria-hidden="true">↗</span>
                </Button>
              )}
              {project.links.repo && (
                <Button
                  href={project.links.repo}
                  target="_blank"
                  rel="noreferrer"
                  variant="secondary"
                  size="md"
                >
                  <span>Source code</span>
                  <span aria-hidden="true">↗</span>
                </Button>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Hero Cover */}
      {project.cover?.url && (
        <section className="px-page-margin-mobile lg:px-page-margin py-gutter-lg border-b border-line">
          <div className="w-full aspect-[16/9] bg-surface border border-line rounded overflow-hidden">
            <img
              src={project.cover.url}
              alt={project.cover.alt || project.title}
              className="w-full h-full object-cover"
            />
          </div>
        </section>
      )}

      {/* Metadata + Case Study Narrative */}
      <section className="px-page-margin-mobile lg:px-page-margin py-gutter-xl lg:py-section border-b border-line">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
          <aside className="lg:col-span-4 flex flex-col gap-gutter-md lg:sticky lg:top-28">
            <div className="border-t border-line pt-3 flex flex-col gap-1">
              <span className="type-mono-sm uppercase text-gray-500">ROLE</span>
              <span className="text-base font-medium text-ink">
                {project.role || 'Full Stack Developer'}
              </span>
            </div>
            <div className="border-t border-line pt-3 flex flex-col gap-1">
              <span className="type-mono-sm uppercase text-gray-500">YEAR</span>
              <span className="type-mono-sm text-ink">{project.year}</span>
            </div>
            {project.stack?.length > 0 && (
              <div className="border-t border-line pt-3 flex flex-col gap-2">
                <span className="type-mono-sm uppercase text-gray-500">TECH STACK</span>
                <div className="flex flex-wrap gap-1.5">
                  {project.stack.map((tech) => (
                    <span
                      key={tech}
                      className="px-3 py-1 rounded-full bg-surface border border-line type-mono-sm uppercase text-ink"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </aside>

          <div className="lg:col-span-7 lg:col-start-6 flex flex-col gap-gutter-md">
            <span className="type-mono-sm uppercase text-gray-700">OVERVIEW &amp; ARCHITECTURE</span>
            {contentBlocks.length > 0 ? (
              contentBlocks.map((block, idx) => (
                <p key={idx} className="text-lg leading-relaxed text-gray-700">
                  {block}
                </p>
              ))
            ) : (
              <p className="text-lg leading-relaxed text-gray-700">{project.summary}</p>
            )}

            {project.gallery?.length > 0 && (
              <div className="pt-gutter-md grid grid-cols-1 gap-gutter-md">
                {project.gallery.map((img) => (
                  <figure
                    key={img._id || img.url}
                    className="bg-surface border border-line rounded overflow-hidden"
                  >
                    <img
                      src={img.url}
                      alt={img.alt || project.title}
                      loading="lazy"
                      className="w-full h-auto object-cover"
                    />
                  </figure>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Next Project */}
      {nextProject && (
        <section className="px-page-margin-mobile lg:px-page-margin py-gutter-xl bg-surface">
          <Link
            to={`/works/${nextProject.slug}`}
            className="group flex flex-col sm:flex-row sm:items-end justify-between gap-4"
          >
            <div className="flex flex-col gap-2">
              <span className="type-mono-sm uppercase text-gray-700">
                NEXT PROJECT · ({nextProject.year})
              </span>
              <span className="type-display-lg text-ink group-hover:translate-x-2 transition-transform duration-150">
                {nextProject.title}
              </span>
            </div>
            <span className="type-mono-sm uppercase text-ink">VIEW CASE STUDY ↗</span>
          </Link>
        </section>
      )}
    </article>
  );
}
