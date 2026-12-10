import { Button } from '../components/ui/Button.jsx';

export interface RoutePlaceholderProps {
  index: string;
  label: string;
  title: string;
  description: string;
  ctaTo?: string;
  ctaLabel?: string;
}

export function RoutePlaceholder({
  index,
  label,
  title,
  description,
  ctaTo,
  ctaLabel,
}: RoutePlaceholderProps) {
  return (
    <section className="px-page-margin-mobile lg:px-page-margin py-gutter-xl lg:py-section">
      <div className="flex items-center justify-between pb-gutter-md border-b border-line">
        <span className="type-mono-sm uppercase text-gray-700">
          {index} / {label}
        </span>
        <span className="type-mono-sm uppercase text-gray-700">(2026)</span>
      </div>

      <div className="pt-gutter-xl flex flex-col gap-gutter-md max-w-4xl">
        <h1 className="type-display-xl uppercase text-ink">{title}</h1>
        <p className="text-lg text-gray-700 max-w-prose">{description}</p>
        {ctaTo && ctaLabel && (
          <div className="pt-2">
            <Button to={ctaTo} size="lg">
              <span>{ctaLabel}</span>
              <span aria-hidden="true" className="type-mono-sm">
                ↗
              </span>
            </Button>
          </div>
        )}
      </div>
    </section>
  );
}
