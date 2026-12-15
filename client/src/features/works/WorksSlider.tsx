import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { gsap } from '../../lib/gsap.js';
import { getLocalized } from '../../lib/i18n.js';
import { useReducedMotion } from '../../lib/reducedMotion.js';
import { useInfiniteSlider, wrapIndex } from './useInfiniteSlider.js';
import { WorkDetailOverlay } from './WorkDetailOverlay.jsx';
import type { WorkItem } from './types.js';
import './WorksSlider.css';

export interface WorksSliderProps {
  works: WorkItem[];
  isLoading?: boolean;
  isError?: boolean;
  onRetry?: () => void;
  activeSlug?: string;
}

function padTwo(n: number): string {
  return String(n).padStart(2, '0');
}

export function WorksSlider({
  works,
  isLoading = false,
  isError = false,
  onRetry,
  activeSlug,
}: WorksSliderProps) {
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const reducedMotion = useReducedMotion();
  const [hasInteracted, setHasInteracted] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const introPlayedRef = useRef(false);
  const minimapRef = useRef<HTMLElement | null>(null);

  const selectedWork = activeSlug
    ? works.find((w) => w.slug === activeSlug) ?? null
    : null;

  const isOverlayOpen = Boolean(selectedWork);

  const handleActivate = useCallback(
    (wrappedIdx: number) => {
      const target = works[wrappedIdx];
      if (!target) return;
      navigate(`/works/${target.slug}`);
    },
    [navigate, works]
  );

  const handleCloseOverlay = useCallback(() => {
    navigate('/works');
  }, [navigate]);

  const handleFirstInteract = useCallback(() => {
    setHasInteracted(true);
  }, []);

  const {
    stageRef,
    mmThumbRef,
    visibleIndices,
    activeIndex,
    registerPanelRef,
    registerPanelImgRef,
    registerThumbRef,
    registerThumbImgRef,
    registerInfoLeftRef,
    registerInfoRightRef,
    handlePanelClick,
  } = useInfiniteSlider({
    count: works.length,
    isOverlayOpen,
    onActivate: handleActivate,
    onFirstInteract: handleFirstInteract,
  });

  // One-time intro animation via GSAP (clip-path reveal + title mask-rise + minimap fade)
  useEffect(() => {
    if (introPlayedRef.current || works.length === 0 || reducedMotion) return;
    const stage = stageRef.current;
    if (!stage) return;

    const firstFrame = stage.querySelector<HTMLElement>('.works-panel[data-i="0"] .works-frame');
    const firstTitle = stage.querySelector<HTMLElement>(
      '.works-panel[data-i="0"] .works-ln > span'
    );
    const firstCat = stage.querySelector<HTMLElement>('.works-panel[data-i="0"] .works-cap p');
    const mm = minimapRef.current;

    if (!firstFrame || !firstTitle) return;
    introPlayedRef.current = true;

    const ctx = gsap.context(() => {
      gsap.from(firstFrame, {
        clipPath: 'inset(100% 0 0 0 round 6px)',
        duration: 1.15,
        ease: 'power3.inOut',
        clearProps: 'clipPath',
      });
      gsap.from(firstTitle, {
        yPercent: 105,
        duration: 0.9,
        delay: 0.55,
        ease: 'power3.out',
        clearProps: 'transform',
      });
      if (firstCat) {
        gsap.from(firstCat, {
          opacity: 0,
          duration: 0.7,
          delay: 0.75,
          clearProps: 'opacity',
        });
      }
      if (mm) {
        gsap.from(mm, {
          opacity: 0,
          duration: 0.7,
          delay: 0.85,
          clearProps: 'opacity',
        });
      }
    }, stage);

    return () => ctx.revert();
  }, [works.length, reducedMotion, stageRef]);

  if (isLoading) {
    return (
      <div
        className="fixed inset-0 bg-[#FAFAFA] p-5 flex items-center justify-center"
        aria-label={t('works.loadingWorks')}
      >
        <div className="w-full h-full rounded-md bg-[#E6E6E6] animate-pulse flex items-end p-8">
          <div className="space-y-3 w-full max-w-md">
            <div className="h-3 w-28 bg-[#CFCFCF] rounded-sm" />
            <div className="h-12 w-3/4 bg-[#CFCFCF] rounded-sm" />
          </div>
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="fixed inset-0 bg-[#FAFAFA] text-[#0A0A0A] flex flex-col items-center justify-center gap-4 p-6">
        <p className="type-mono-sm uppercase text-[#4A4A4A]">{t('works.unableToLoad')}</p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="rounded-full border border-[#0A0A0A] px-5 py-2 type-mono-sm uppercase hover:bg-[#0A0A0A] hover:text-[#FAFAFA] transition-colors"
          >
            {t('common.retry')}
          </button>
        )}
      </div>
    );
  }

  if (works.length === 0) {
    return (
      <div className="fixed inset-0 bg-[#FAFAFA] text-[#0A0A0A] flex items-center justify-center p-6">
        <p className="type-mono-sm uppercase text-[#4A4A4A]">{t('works.noWorks')}</p>
      </div>
    );
  }

  const count = works.length;
  const activeWrapped = wrapIndex(activeIndex, count);
  const activeWork = works[activeWrapped];

  return (
    <>
      <section
        ref={stageRef}
        className="works-stage"
        aria-label="Selected works"
        aria-hidden={isOverlayOpen}
      >
        <ul className="works-panels">
          {visibleIndices.map((vIdx) => {
            const wrapped = wrapIndex(vIdx, count);
            const work = works[wrapped];
            const isActive = vIdx === activeIndex;
            const imgBroken = Boolean(failedImages[work._id]);
            const workTitle = getLocalized(work.title, i18n.language);
            const workCategory = getLocalized(work.category, i18n.language);

            return (
              <li
                key={vIdx}
                ref={registerPanelRef(vIdx)}
                data-i={vIdx}
                className="works-panel"
                onClick={() => handlePanelClick(vIdx)}
              >
                <div
                  className="works-frame"
                  style={{ '--tone': work.tone || '#cfcfcf' } as React.CSSProperties}
                >
                  {work.image?.url && !imgBroken && (
                    <img
                      ref={registerPanelImgRef(vIdx)}
                      src={work.image.url}
                      alt={work.image.alt || `${workTitle} preview`}
                      loading="eager"
                      decoding="async"
                      draggable={false}
                      onError={() =>
                        setFailedImages((prev) => ({ ...prev, [work._id]: true }))
                      }
                    />
                  )}
                  <div className="works-cap">
                    <p>{workCategory}</p>
                    <h2>
                      <button
                        type="button"
                        tabIndex={isActive && !isOverlayOpen ? 0 : -1}
                        aria-label={t('works.openDetailsFor', { title: workTitle })}
                        onClick={(e) => {
                          e.stopPropagation();
                          handlePanelClick(vIdx);
                        }}
                      >
                        <span className="works-ln">
                          <span>{workTitle}</span>
                        </span>
                      </button>
                    </h2>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>

        <aside ref={minimapRef} className="works-minimap" aria-hidden="true">
          <div className="works-mm inf inf-left">
            {visibleIndices.map((vIdx) => {
              const wrapped = wrapIndex(vIdx, count);
              const work = works[wrapped];
              return (
                <div key={vIdx} ref={registerInfoLeftRef(vIdx)} className="works-mi">
                  <span className="works-mm-num">{padTwo(wrapped + 1)}</span>
                  <span className="truncate">{getLocalized(work.category, i18n.language)}</span>
                  <span className="works-mm-mut truncate">{getLocalized(work.shortDescription, i18n.language)}</span>
                </div>
              );
            })}
          </div>

          <div ref={mmThumbRef} className="works-mm th">
            {visibleIndices.map((vIdx) => {
              const wrapped = wrapIndex(vIdx, count);
              const work = works[wrapped];
              const imgBroken = Boolean(failedImages[work._id]);
              return (
                <div
                  key={vIdx}
                  ref={registerThumbRef(vIdx)}
                  className="works-mi"
                  style={{ '--tone': work.tone || '#cfcfcf' } as React.CSSProperties}
                >
                  {work.image?.url && !imgBroken && (
                    <img
                      ref={registerThumbImgRef(vIdx)}
                      src={work.image.url}
                      alt=""
                      loading="eager"
                      decoding="async"
                      draggable={false}
                      onError={() =>
                        setFailedImages((prev) => ({ ...prev, [work._id]: true }))
                      }
                    />
                  )}
                </div>
              );
            })}
          </div>

          <div className="works-mm inf inf-right">
            {visibleIndices.map((vIdx) => {
              const wrapped = wrapIndex(vIdx, count);
              const work = works[wrapped];
              return (
                <div key={vIdx} ref={registerInfoRightRef(vIdx)} className="works-mi">
                  <span className="truncate">{getLocalized(work.title, i18n.language)}</span>
                  <span className="works-mm-num">{work.year}</span>
                  <span aria-hidden="true" />
                </div>
              );
            })}
          </div>
        </aside>

        <div className={`works-hint${hasInteracted ? ' is-gone' : ''}`} aria-hidden="true">
          {t('works.dragHint')}
        </div>

        <p className="sr-only" aria-live="polite">
          {activeWork
            ? t('works.projectAnnounce', {
                current: activeWrapped + 1,
                total: count,
                title: getLocalized(activeWork.title, i18n.language),
              })
            : ''}
        </p>
      </section>

      <WorkDetailOverlay work={selectedWork} onClose={handleCloseOverlay} />
    </>
  );
}
