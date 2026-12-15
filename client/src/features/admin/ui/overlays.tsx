import { useEffect, useRef, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { CALM, EXPO } from './motion.js';

export interface SheetProps {
  open: boolean;
  onClose: () => void;
  eyebrow?: string;
  title: string;
  footer?: ReactNode;
  children?: ReactNode;
}

export function Sheet({ open, onClose, eyebrow, title, footer, children }: SheetProps) {
  const panelRef = useRef<HTMLElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return undefined;
    const prevFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const timer = window.setTimeout(() => closeRef.current?.focus(), 40);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCloseRef.current();
        return;
      }
      if (e.key !== 'Tab' || !panelRef.current) return;
      const focusable = [
        ...panelRef.current.querySelectorAll<HTMLElement>(
          'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])'
        ),
      ];
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!first || !last) return;
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('keydown', onKeyDown);
      prevFocus?.focus();
    };
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[70]">
          <motion.div
            aria-hidden="true"
            onClick={onClose}
            className="adm-backdrop fixed inset-0"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
          />
          <motion.aside
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className="adm-float fixed bottom-3 right-3 top-3 z-10 flex w-[min(500px,calc(100vw-24px))] flex-col overflow-hidden rounded-[26px] max-sm:inset-0 max-sm:w-full max-sm:rounded-none"
            initial={{ x: '104%' }}
            animate={{ x: 0 }}
            exit={{ x: '104%' }}
            transition={{ duration: 0.45, ease: EXPO }}
          >
            <div className="flex items-center justify-between gap-4 border-b border-[var(--adm-line)] px-[22px] py-4 shrink-0">
              <div className="flex flex-col min-w-0">
                {eyebrow && (
                  <span className="adm-mono adm-faint text-[11px] uppercase tracking-wider">
                    {eyebrow}
                  </span>
                )}
                <h2 className="text-[20px] font-bold tracking-[-0.02em] truncate">{title}</h2>
              </div>
              <button
                ref={closeRef}
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="adm-icon-btn shrink-0"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <div className="adm-scroll flex-1 overflow-y-auto overscroll-contain p-[22px]">
              {children}
            </div>

            {footer && (
              <div className="flex items-center justify-end gap-2 border-t border-[var(--adm-line)] px-[22px] py-3.5 shrink-0 max-sm:pb-[max(14px,env(safe-area-inset-bottom))]">
                {footer}
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}

export interface AdminConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  onCancel: () => void;
  onConfirm: () => void;
  isPending?: boolean;
  confirmLabel?: string;
}

export function AdminConfirmDialog({
  open,
  title,
  message,
  onCancel,
  onConfirm,
  isPending,
  confirmLabel = 'Confirm delete',
}: AdminConfirmDialogProps) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  const onCancelRef = useRef(onCancel);
  const isPendingRef = useRef(isPending);

  useEffect(() => {
    onCancelRef.current = onCancel;
    isPendingRef.current = isPending;
  }, [onCancel, isPending]);

  useEffect(() => {
    if (!open) return undefined;
    const prevFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const timer = window.setTimeout(() => cancelRef.current?.focus(), 40);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isPendingRef.current) onCancelRef.current();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('keydown', onKeyDown);
      prevFocus?.focus();
    };
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
          <motion.div
            aria-hidden="true"
            onClick={isPending ? undefined : onCancel}
            className="adm-backdrop fixed inset-0"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          />
          <motion.div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="adm-confirm-title"
            className="adm-float relative z-10 w-full max-w-md rounded-[24px] p-6 flex flex-col gap-3"
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 6 }}
            transition={{ duration: 0.28, ease: CALM }}
          >
            <span className="adm-mono adm-faint text-[11px] uppercase tracking-wider">
              CONFIRM ACTION
            </span>
            <h3 id="adm-confirm-title" className="text-[19px] font-semibold tracking-[-0.015em]">
              {title}
            </h3>
            <p className="adm-muted text-[13.5px] leading-relaxed">{message}</p>
            <div className="pt-2 flex items-center justify-end gap-2">
              <button
                ref={cancelRef}
                type="button"
                onClick={onCancel}
                disabled={isPending}
                className="adm-btn adm-btn-sm"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={onConfirm}
                disabled={isPending}
                className="adm-btn adm-btn-ink adm-btn-sm"
              >
                {isPending ? 'Working...' : confirmLabel}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
