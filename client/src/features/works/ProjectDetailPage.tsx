import { useRef } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { Button } from '../../components/ui/Button.jsx';
import { requestScrollTriggerRefresh } from '../../lib/gsap.js';
import { useProjectBySlug } from './api.js';
import { useProjectDetailAnimations } from './useProjectDetailAnimations.js';

export function ProjectDetailPage() {
  const { slug } = useParams();
  const query = useProjectBySlug(slug);

  const articleRef = useRef<HTMLElement | null>(null);
  const progressRef = useRef<HTMLDivElement | null>(null);
  const titleRef = useRef<HTMLHeadingElement | null>(null);
  const coverFrameRef = useRef<HTMLDivElement | null>(null);
  const coverImgRef = useRef<HTMLImageElement | null>(null);

  const project = query.data?.project;
  const nextProject = query.data?.nextProject;

  useProjectDetailAnimations({
    articleRef,
    progressRef,
    titleRef,
    coverFrameRef,
    coverImgRef,
    slug,
    hasProject: Boolean(project),
  });

  if (query.isLoading) {
    return (
      <section className="px-page-margin-mobile lg:px-page-margin py-gutter-xl lg:py-section">
        <div className="flex flex-col gap-6">
          <div className="h-4 w-32 bg-line rounded-sm animate-pulse" />
          <div className="h-14 w-3/4 bg-line rounded-sm animate-pulse" />
          <div className="w-full aspect-[16/9] bg-surface border border-line rounded animate-pulse" />
          <span className="type-mono-sm uppercase text-gray-500">LOADING CASE STUDY...</span>
        </div>
      </section>
    );
  }

  if (query.isError || !project) {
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

  const contentBlocks = String(project.content || '')
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <article ref={articleRef} className="relative bg-bg text-ink">
      {/* Scrubbed Scroll Progress Hairline */}
      <div
        aria-hidden="true"
        className="fixed top-20 inset-x-0 z-30 h-[2px] bg-line/40 pointer-events-none"
      >
        <div
          ref={progressRef}
          className="h-full w-full bg-ink origin-left will-change-transform"
          style={{ transform: 'scaleX(0)' }}
        />
      </div>

      {/* Editorial Header */}
      <section className="px-page-margin-mobile lg:px-page-margin pt-gutter-xl pb-gutter-lg border-b border-line">
        <div className="flex flex-col gap-gutter-lg">
          <div
            data-detail-hero
            className="flex flex-wrap items-center justify-between gap-4 pb-gutter-sm border-b border-line"
          >
            <Link
              to="/works"
              className="group inline-flex items-center gap-2 type-mono-sm uppercase text-gray-700 hover:text-ink transition-colors"
            >
              <ArrowLeft
                className="h-3.5 w-3.5 transition-transform duration-150 group-hover:-translate-x-1"
                aria-hidden="true"
              />
              <span>ALL WORKS</span>
            </Link>
            <span className="type-mono-sm uppercase text-gray-700 tabular-nums">
              {String(project.category || 'project').replace(/-/g, ' ')} · ({project.year})
            </span>
          </div>

          <h1
            ref={titleRef}
            className="type-display-xl uppercase text-ink text-balance max-w-6xl"
          >
            {project.title}
          </h1>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-md items-end">
            <p
              data-detail-hero
              className="lg:col-span-8 text-lg sm:text-xl leading-relaxed text-gray-700 max-w-3xl"
            >
              {project.summary}
            </p>

            {(project.links?.live || project.links?.repo) && (
              <div
                data-detail-hero
                className="lg:col-span-4 flex flex-wrap items-center lg:justify-end gap-3"
              >
                {project.links.live && (
                  <Button href={project.links.live} target="_blank" rel="noreferrer" size="md">
                    <span>Live site</span>
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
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
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </Button>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Hero Cover with Clip-Path Reveal & Scrub Parallax */}
      {project.cover?.url && (
        <section className="px-page-margin-mobile lg:px-page-margin py-gutter-lg lg:py-gutter-xl border-b border-line">
          <div
            ref={coverFrameRef}
            className="w-full aspect-[16/9] bg-surface border border-line rounded overflow-hidden"
          >
            <img
              ref={coverImgRef}
              src={project.cover.url}
              alt={project.cover.alt || project.title}
              width={1480}
              height={1000}
              onLoad={() => requestScrollTriggerRefresh()}
              className="w-full h-full object-cover will-change-transform"
            />
          </div>
        </section>
      )}

      {/* Sticky Metadata Rail + Case Study Narrative */}
      <section className="px-page-margin-mobile lg:px-page-margin py-gutter-xl lg:py-section border-b border-line">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
          <aside className="lg:col-span-4 flex flex-col gap-gutter-md lg:sticky lg:top-28">
            <div data-detail-meta className="border-t border-line pt-3 flex flex-col gap-1">
              <span className="type-mono-sm uppercase text-gray-500">ROLE</span>
              <span className="text-base font-medium text-ink">
                {project.role || 'Full Stack Developer'}
              </span>
            </div>
            <div data-detail-meta className="border-t border-line pt-3 flex flex-col gap-1">
              <span className="type-mono-sm uppercase text-gray-500">YEAR</span>
              <span className="type-mono-sm text-ink tabular-nums">({project.year})</span>
            </div>
            <div data-detail-meta className="border-t border-line pt-3 flex flex-col gap-1">
              <span className="type-mono-sm uppercase text-gray-500">DISCIPLINE</span>
              <span className="type-mono-sm uppercase text-ink">
                {String(project.category || 'web-app').replace(/-/g, ' ')}
              </span>
            </div>
            {project.stack?.length > 0 && (
              <div data-detail-meta className="border-t border-line pt-3 flex flex-col gap-2">
                <span className="type-mono-sm uppercase text-gray-500">TECH STACK</span>
                <div className="flex flex-wrap gap-1.5">
                  {project.stack.map((tech: string) => (
                    <span
                      key={tech}
                      className="px-3 py-1 rounded-full bg-surface border border-line type-mono-sm uppercase text-ink hover:bg-ink hover:text-bg transition-colors duration-150"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </aside>

          <div className="lg:col-span-7 lg:col-start-6 flex flex-col gap-gutter-lg">
            <div className="flex items-center justify-between pb-3 border-b border-line">
              <span className="type-mono-sm uppercase text-gray-700">OVERVIEW &amp; ARCHITECTURE</span>
              <span className="type-mono-sm uppercase text-gray-500">CASE STUDY</span>
            </div>

            <div className="flex flex-col gap-gutter-md">
              {contentBlocks.length > 0 ? (
                contentBlocks.map((block, idx) => (
                  <p
                    key={idx}
                    data-detail-block
                    className="text-lg sm:text-xl leading-relaxed text-gray-700"
                  >
                    {block}
                  </p>
                ))
              ) : (
                <p data-detail-block className="text-lg sm:text-xl leading-relaxed text-gray-700">
                  {project.summary}
                </p>
              )}
            </div>

            {project.gallery?.length > 0 && (
              <div className="pt-gutter-md grid grid-cols-1 gap-gutter-md">
                {project.gallery.map((img: any) => (
                  <figure
                    key={img._id || img.url}
                    data-detail-block
                    className="bg-surface border border-line rounded overflow-hidden"
                  >
                    <img
                      src={img.url}
                      alt={img.alt || project.title}
                      loading="lazy"
                      onLoad={() => requestScrollTriggerRefresh()}
                      className="w-full h-auto object-cover"
                    />
                  </figure>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Next Project Architectural Strip */}
      {nextProject && (
        <section className="dark-surface bg-ink text-bg px-page-margin-mobile lg:px-page-margin py-gutter-xl lg:py-section border-t border-dark-outline">
          <Link
            to={`/works/${nextProject.slug}`}
            className="group flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md"
          >
            <div className="flex flex-col gap-3">
              <span className="type-mono-sm uppercase text-gray-500">
                NEXT PROJECT · ({nextProject.year})
              </span>
              <span className="type-display-lg uppercase text-bg transition-transform duration-300 ease-[var(--ease-editorial)] group-hover:translate-x-3">
                {nextProject.title}
              </span>
            </div>
            <span className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-dark-outline type-mono-sm uppercase text-bg group-hover:bg-bg group-hover:text-ink transition-colors duration-150 w-fit">
              <span>VIEW CASE STUDY</span>
              <ArrowUpRight
                className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                aria-hidden="true"
              />
            </span>
          </Link>
        </section>
      )}
    </article>
  );
}
