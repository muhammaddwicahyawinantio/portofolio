import { forwardRef } from 'react';
import { Link } from 'react-router-dom';
import clsx from 'clsx';
import { requestScrollTriggerRefresh } from '../../../../lib/gsap.js';
import type { ProjectItem } from '../../../../types/domain.ts';

export interface WorkCardProps {
  project: ProjectItem;
  index: number;
  total: number;
  isCenter: boolean;
  isReducedMotion: boolean;
  onSelectSideCard: (index: number) => void;
}

export const WorkCard = forwardRef<HTMLElement, WorkCardProps>(function WorkCard(
  { project, index, total, isCenter, isReducedMotion, onSelectSideCard },
  ref
) {
  const numLabel = String(index + 1).padStart(2, '0');
  const totalLabel = String(total).padStart(2, '0');
  const targetHref = project.slug ? `/works/${project.slug}` : '/works';
  const coverUrl = project.cover?.url || '';
  const coverAlt = project.cover?.alt || project.title;

  const cardInner = (
    <div className="relative w-full h-full bg-ink-soft border border-dark-outline rounded overflow-hidden flex flex-col">
      <div className="relative flex-1 overflow-hidden bg-ink">
        {coverUrl ? (
          <img
            src={coverUrl}
            alt={coverAlt}
            width={640}
            height={800}
            loading={index <= 2 ? 'eager' : 'lazy'}
            onLoad={() => requestScrollTriggerRefresh()}
            className={clsx(
              'w-full h-full object-cover transition-transform duration-300 ease-[var(--ease-ui)]',
              isCenter ? 'grayscale-0 group-hover:scale-[1.03]' : 'grayscale opacity-90'
            )}
          />
        ) : (
          <div className="w-full h-full flex flex-col justify-between p-6 bg-ink">
            <span className="type-mono-sm uppercase text-gray-500">
              {numLabel} / {project.category || 'SELECTED'}
            </span>
            <div className="space-y-2">
              <div className="h-2.5 w-2/3 bg-dark-outline" />
              <div className="h-2 w-1/2 bg-dark-outline" />
            </div>
          </div>
        )}

        <span className="absolute top-4 left-4 px-2.5 py-1 rounded-full bg-ink text-bg border border-dark-outline type-mono-sm uppercase">
          {numLabel}
        </span>

        {project.stack && project.stack.length > 0 && isCenter && (
          <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-center gap-1.5 pointer-events-none">
            {project.stack.slice(0, 3).map((tech) => (
              <span
                key={tech}
                className="px-2.5 py-0.5 rounded-full bg-ink/90 text-bg border border-dark-outline type-mono-sm uppercase"
              >
                {tech}
              </span>
            ))}
          </div>
        )}
      </div>

      {isReducedMotion && (
        <div className="p-4 border-t border-dark-outline bg-ink-soft flex items-baseline justify-between gap-3">
          <div className="min-w-0">
            <span className="block type-mono-sm uppercase text-gray-500">
              {project.category} · ({project.year || 2026})
            </span>
            <h3 className="font-display text-lg font-semibold text-bg truncate">
              {project.title}
            </h3>
          </div>
          <span aria-hidden="true" className="type-mono-sm text-bg shrink-0">
            ↗
          </span>
        </div>
      )}
    </div>
  );

  return (
    <article
      ref={ref}
      role="group"
      aria-roledescription="slide"
      aria-label={`${index + 1} dari ${total}: ${project.title}`}
      className={clsx(
        isReducedMotion
          ? 'relative shrink-0 snap-center w-[78vw] sm:w-[340px] lg:w-[380px] aspect-[4/5]'
          : 'absolute w-[72vw] sm:w-[320px] lg:w-[380px] aspect-[4/5] max-h-[430px] select-none'
      )}
      style={isReducedMotion ? undefined : { transformStyle: 'preserve-3d' }}
    >
      {isCenter || isReducedMotion ? (
        <Link
          to={targetHref}
          draggable={false}
          aria-label={`Open project ${project.title} (${numLabel} / ${totalLabel})`}
          className="group block w-full h-full focus-visible:outline-2 focus-visible:outline-offset-4"
        >
          {cardInner}
        </Link>
      ) : (
        <button
          type="button"
          onClick={() => onSelectSideCard(index)}
          aria-label={`Focus project ${numLabel}: ${project.title}`}
          className="block w-full h-full text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4"
        >
          {cardInner}
        </button>
      )}

      {/* Monochrome elliptical floor light & soft reflection beneath active center card */}
      {!isReducedMotion && (
        <div
          aria-hidden="true"
          className={clsx(
            'pointer-events-none absolute -bottom-10 left-1/2 -translate-x-1/2 w-[115%] h-14 transition-opacity duration-500',
            isCenter ? 'opacity-100' : 'opacity-0'
          )}
        >
          <div
            className="w-full h-full rounded-full"
            style={{
              background:
                'radial-gradient(ellipse at center, rgba(250, 250, 250, 0.24) 0%, rgba(207, 207, 207, 0.09) 44%, rgba(10, 10, 10, 0) 76%)',
              filter: 'blur(8px)',
            }}
          />
          <div
            className="mx-auto -mt-10 w-[76%] h-px"
            style={{
              background:
                'linear-gradient(90deg, rgba(250,250,250,0) 0%, rgba(250,250,250,0.65) 50%, rgba(250,250,250,0) 100%)',
            }}
          />
        </div>
      )}
    </article>
  );
});
