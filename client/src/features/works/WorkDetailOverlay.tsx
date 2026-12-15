import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowUpRight, X } from 'lucide-react';
import { gsap } from '../../lib/gsap.js';
import { getLocalized } from '../../lib/i18n.js';
import { useReducedMotion } from '../../lib/reducedMotion.js';
import type { WorkItem } from './types.js';

export interface WorkDetailOverlayProps {
  work: WorkItem | null;
  onClose: () => void;
}

export function WorkDetailOverlay({ work, onClose }: WorkDetailOverlayProps) {
  const { t, i18n } = useTranslation();
  const overlayRef = useRef<HTMLElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const reducedMotion = useReducedMotion();
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  const isOpen = Boolean(work);
  const imgError = Boolean(work?.image?.url && failedUrl === work.image.url);

  useEffect(() => {
    if (!isOpen) return undefined;

    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const el = overlayRef.current;
    if (el) {
      el.scrollTop = 0;
      if (!reducedMotion) {
        gsap.fromTo(
          el,
          { yPercent: 100 },
          { yPercent: 0, duration: 0.65, ease: 'power3.out', clearProps: 'transform' }
        );
      }
    }

    const focusTimer = window.setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 60);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleKeyDown);
      previousFocusRef.current?.focus({ preventScroll: true });
    };
  }, [isOpen, onClose, reducedMotion]);

  if (!work) return null;

  const hasLive = Boolean(work.liveUrl && work.liveUrl.trim());
  const hasRepo = Boolean(work.repoUrl && work.repoUrl.trim());
  const title = getLocalized(work.title, i18n.language);
  const category = getLocalized(work.category, i18n.language);
  const description = getLocalized(work.description, i18n.language);

  return (
    <section
      ref={overlayRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="work-detail-title"
      className="fixed inset-0 z-50 bg-[#FFFFFF] text-[#0A0A0A] overflow-y-auto"
    >
      <button
        ref={closeBtnRef}
        type="button"
        onClick={onClose}
        className="fixed top-7 right-8 z-10 inline-flex items-center gap-2 rounded-full border border-[#0A0A0A] bg-[#FFFFFF] px-4 py-2 type-mono-sm uppercase text-[#0A0A0A] hover:bg-[#0A0A0A] hover:text-[#FAFAFA] transition-colors focus-visible:outline-2 focus-visible:outline-[#0A0A0A] focus-visible:outline-offset-2"
      >
        <span>{t('common.close')}</span>
        <X className="h-3.5 w-3.5" aria-hidden="true" />
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 p-6 lg:p-8 min-h-full">
        <div className="lg:col-span-5 lg:sticky lg:top-8 lg:self-start pt-14 lg:pt-16">
          <div className="flex items-center gap-4 type-mono-sm uppercase text-[#4A4A4A]">
            <span>{category}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{work.year}</span>
          </div>

          <h2
            id="work-detail-title"
            className="mt-4 mb-6 font-semibold tracking-[-0.04em] leading-[0.98] text-[clamp(2.2rem,4.5vw,4.5rem)]"
          >
            {title}
          </h2>

          {description && (
            <p className="max-w-[46ch] text-base leading-relaxed text-[#4A4A4A]">
              {description}
            </p>
          )}

          {work.stack.length > 0 && (
            <ul className="flex flex-wrap gap-2 my-6" aria-label="Technology stack">
              {work.stack.map((tech) => (
                <li
                  key={tech}
                  className="rounded-full border border-[#CFCFCF] px-3 py-1 type-mono-sm text-[#0A0A0A]"
                >
                  {tech}
                </li>
              ))}
            </ul>
          )}

          {(hasLive || hasRepo) && (
            <div className="flex flex-wrap gap-3 mt-6">
              {hasLive && (
                <a
                  href={work.liveUrl}
                  target={work.liveUrl.startsWith('http') ? '_blank' : undefined}
                  rel={work.liveUrl.startsWith('http') ? 'noreferrer noopener' : undefined}
                  className="inline-flex items-center gap-2 rounded-full border border-[#0A0A0A] bg-[#0A0A0A] text-[#FAFAFA] px-5 py-2.5 text-sm font-medium hover:bg-[#262626] transition-colors"
                >
                  <span>{t('works.livePreview')}</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>
              )}
              {hasRepo && (
                <a
                  href={work.repoUrl}
                  target={work.repoUrl.startsWith('http') ? '_blank' : undefined}
                  rel={work.repoUrl.startsWith('http') ? 'noreferrer noopener' : undefined}
                  className="inline-flex items-center gap-2 rounded-full border border-[#0A0A0A] text-[#0A0A0A] px-5 py-2.5 text-sm font-medium hover:bg-[#FAFAFA] transition-colors"
                >
                  <span>{t('works.sourceCode')}</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>
              )}
            </div>
          )}
        </div>

        <figure
          className="lg:col-span-7 rounded-md overflow-hidden min-h-[50vh] lg:min-h-[75vh] border border-[#E6E6E6]"
          style={{ backgroundColor: work.tone || '#cfcfcf' }}
        >
          {work.image?.url && !imgError ? (
            <img
              src={work.image.url}
              alt={work.image.alt || `${title} preview`}
              loading="eager"
              decoding="async"
              onError={() => setFailedUrl(work.image.url)}
              className="w-full h-full object-cover block"
            />
          ) : (
            <div className="w-full h-full min-h-[50vh] flex items-center justify-center p-8">
              <span className="type-mono-sm uppercase text-[#4A4A4A]">{title}</span>
            </div>
          )}
        </figure>
      </div>
    </section>
  );
}
