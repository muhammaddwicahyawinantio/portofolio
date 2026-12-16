import { useTranslation } from 'react-i18next';
import { getLocalized } from '../../../lib/i18n.js';
import type { Asset3D } from '../../../types/domain.ts';
import { Asset3DViewer } from './Asset3DViewer.jsx';

export interface Asset3DCardProps {
  asset: Asset3D;
  index: number;
  active: boolean;
  onSelect: (asset: Asset3D) => void;
}

export function Asset3DCard({ asset, index, active, onSelect }: Asset3DCardProps) {
  const { i18n } = useTranslation();
  const title = getLocalized(asset.title, i18n.language);
  const description = getLocalized(asset.description, i18n.language);
  const category = getLocalized(asset.category, i18n.language) || 'Props';
  const num = String(index + 1).padStart(2, '0');

  return (
    <article className="asset-3d-card group flex flex-col rounded-[14px] border border-line bg-surface overflow-hidden hover:border-ink transition-colors duration-150 ease-[var(--ease-ui)]">
      <div className="relative w-full aspect-[4/3] border-b border-line bg-bg">
        <Asset3DViewer
          title={title}
          glbUrl={asset.glbUrl}
          posterUrl={asset.posterUrl}
          variantIndex={index}
          interactive={false}
          active={active}
        />
        <button
          type="button"
          onClick={() => onSelect(asset)}
          aria-label={`Inspect ${title} in 3D`}
          className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-surface/95 border border-line type-mono-sm uppercase text-ink hover:bg-ink hover:text-bg hover:border-ink transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          Inspect ↗
        </button>
      </div>

      <button
        type="button"
        onClick={() => onSelect(asset)}
        className="flex-1 text-left p-5 flex flex-col justify-between gap-3 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ink"
      >
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="type-mono-sm uppercase text-gray-700">
              {num} · {category}
            </span>
            <span className="type-mono-sm uppercase text-gray-500">
              {asset.glbUrl ? 'GLB' : 'DUMMY'}
            </span>
          </div>
          <h2 className="type-headline-md text-ink tracking-tight group-hover:translate-x-1 transition-transform duration-150 ease-[var(--ease-ui)]">
            {title}
          </h2>
          {description && (
            <p className="text-sm text-gray-700 line-clamp-2">{description}</p>
          )}
        </div>

        {asset.tags && asset.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {asset.tags.slice(0, 3).map((tag) => (
              <span
                key={tag}
                className="px-2 py-0.5 rounded-full border border-line bg-bg type-mono-sm text-[11px] uppercase text-gray-700"
              >
                {tag}
              </span>
            ))}
          </div>
        )}
      </button>
    </article>
  );
}
