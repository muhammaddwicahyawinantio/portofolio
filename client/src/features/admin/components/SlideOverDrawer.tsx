import type { ReactNode } from 'react';
import { Sheet } from '../ui/overlays.jsx';

export interface SlideOverDrawerProps {
  open: boolean;
  onClose: () => void;
  eyebrow?: string;
  title: string;
  footer?: ReactNode;
  children?: ReactNode;
}

export function SlideOverDrawer({
  open,
  onClose,
  eyebrow,
  title,
  footer,
  children,
}: SlideOverDrawerProps) {
  return (
    <Sheet open={open} onClose={onClose} eyebrow={eyebrow} title={title} footer={footer}>
      {children}
    </Sheet>
  );
}
