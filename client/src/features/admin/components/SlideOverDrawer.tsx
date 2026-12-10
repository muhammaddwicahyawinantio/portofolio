import { useEffect, type ReactNode } from 'react';

export interface SlideOverDrawerProps {
  open: boolean;
  onClose: () => void;
  eyebrow?: string;
  title: string;
  footer?: ReactNode;
  children?: ReactNode;
}

export function SlideOverDrawer({ open, onClose, eyebrow, title, footer, children }: SlideOverDrawerProps) {
  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-ink/40"
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="relative z-10 w-full max-w-lg bg-surface border-l border-line flex flex-col justify-between h-full overflow-hidden"
      >
        <div className="p-gutter-md border-b border-line flex items-center justify-between gap-4 shrink-0">
          <div className="flex flex-col min-w-0">
            {eyebrow && <span className="type-mono-sm uppercase text-gray-700">{eyebrow}</span>}
            <h2 className="type-headline-md text-ink truncate">{title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="w-8 h-8 rounded-full border border-line flex items-center justify-center type-mono-sm text-ink hover:bg-ink hover:text-bg transition-colors duration-150 shrink-0"
          >
            ×
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-gutter-md">{children}</div>

        {footer && (
          <div className="p-4 border-t border-line bg-surface flex items-center justify-end gap-2 shrink-0">
            {footer}
          </div>
        )}
      </aside>
    </div>
  );
}
