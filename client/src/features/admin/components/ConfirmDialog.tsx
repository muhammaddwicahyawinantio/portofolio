import { AdminConfirmDialog } from '../ui/overlays.jsx';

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
  return (
    <AdminConfirmDialog
      open={open}
      title={title}
      message={message}
      onCancel={onCancel}
      onConfirm={onConfirm}
      isPending={isPending}
      confirmLabel="Delete"
    />
  );
}
