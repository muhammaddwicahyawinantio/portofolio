import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { X } from 'lucide-react';
import { getLocalized } from '../../../lib/i18n.js';
import type { Asset3D } from '../../../types/domain.ts';
import { Asset3DViewer } from './Asset3DViewer.jsx';

export interface Asset3DModalProps {
  asset: Asset3D | null;
  index: number;
  onClose: () => void;
}

function formatBytes(bytes: number | null): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function Asset3DModal({ asset, index, onClose }: Asset3DModalProps) {
  const { i18n } = useTranslation();

  useEffect(() => {
    if (!asset) return undefined;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [asset, onClose]);

  if (!asset) return null;

  const title = getLocalized(asset.title, i18n.language);
  const description = getLocalized(asset.description, i18n.language);
  const category = getLocalized(asset.category, i18n.language) || 'Props';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="asset-3d-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-ink/60"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl bg-surface text-ink border border-ink rounded-[14px] overflow-hidden flex flex-col lg:grid lg:grid-cols-[1.5fr_1fr] max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative h-72 sm:h-96 lg:h-[520px] bg-bg border-b lg:border-b-0 lg:border-r border-line">
          <Asset3DViewer
            title={title}
            glbUrl={asset.glbUrl}
            posterUrl={asset.posterUrl}
            variantIndex={index}
            interactive={true}
            active={true}
          />
        </div>

        <div className="p-6 flex flex-col justify-between gap-6 overflow-y-auto">
          <div className="flex flex-col gap-4">
            <div className="flex items-start justify-between gap-4">
              <div className="flex flex-col gap-1">
                <span className="type-mono-sm uppercase text-gray-700">
                  {category} · {asset.glbUrl ? formatBytes(asset.glbSize) : 'PLACEHOLDER'}
                </span>
                <h2
                  id="asset-3d-modal-title"
                  className="type-headline-lg text-ink tracking-tight"
                >
                  {title}
                </h2>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close 3D inspector"
                className="p-2 rounded-full border border-line bg-bg text-ink hover:bg-ink hover:text-bg hover:border-ink transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>

            {description && (
              <p className="text-sm leading-relaxed text-gray-700">{description}</p>
            )}

            {asset.tags && asset.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {asset.tags.map((tag) => (
                  <span
                    key={tag}
                    className="px-2.5 py-0.5 rounded-full border border-line bg-bg type-mono-sm uppercase text-gray-700"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-line flex flex-col gap-1">
            <span className="type-mono-sm uppercase text-gray-700">CONTROLS</span>
            <span className="text-xs text-gray-700">
              Drag to orbit · Scroll or pinch to zoom · Esc to close
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
