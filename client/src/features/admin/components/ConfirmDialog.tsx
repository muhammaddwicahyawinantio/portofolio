import { Button } from '../../../components/ui/Button.jsx';

export interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  onCancel: () => void;
  onConfirm: () => void;
  isPending?: boolean;
}

export function ConfirmDialog({
  open,
  title,
  message,
  onCancel,
  onConfirm,
  isPending,
}: ConfirmDialogProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div aria-hidden="true" onClick={onCancel} className="fixed inset-0 bg-ink/40" />
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        className="relative z-10 w-full max-w-md bg-surface border border-ink rounded p-gutter-md flex flex-col gap-gutter-sm"
      >
        <span className="type-mono-sm uppercase text-gray-700">CONFIRM ACTION</span>
        <h3 id="confirm-title" className="type-headline-md text-ink">
          {title}
        </h3>
        <p className="text-sm text-gray-700">{message}</p>
        <div className="pt-2 flex items-center justify-end gap-2">
          <Button variant="subtle" size="sm" onClick={onCancel} disabled={isPending}>
            Cancel
          </Button>
          <Button variant="primary" size="sm" onClick={onConfirm} disabled={isPending}>
            {isPending ? 'Deleting...' : 'Delete'}
          </Button>
        </div>
      </div>
    </div>
  );
}
