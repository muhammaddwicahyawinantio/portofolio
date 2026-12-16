import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { ToastContext } from './toastContext.js';
import { CALM } from '../ui/motion.js';

interface ToastItem {
  id: string;
  message: string;
  variant: 'default' | 'success' | 'error';
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const push = useCallback(
    (message: string, variant: ToastItem['variant'] = 'default') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-2), { id, message, variant }]);
      const durationMs = variant === 'error' ? 6000 : 4500;
      window.setTimeout(() => dismiss(id), durationMs);
    },
    [dismiss]
  );

  const value = useMemo(
    () => ({
      success: (msg: string) => push(msg, 'success'),
      error: (msg: string) => push(msg, 'error'),
    }),
    [push]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="pointer-events-none fixed top-20 right-4 z-[90] flex w-[calc(100%-2rem)] max-w-sm flex-col items-end gap-2.5 lg:top-6 lg:right-6"
      >
        <AnimatePresence>
          {toasts.map((t) => {
            const Icon =
              t.variant === 'error'
                ? AlertCircle
                : t.variant === 'success'
                  ? CheckCircle2
                  : Info;
            const badge =
              t.variant === 'error' ? 'GAGAL' : t.variant === 'success' ? 'BERHASIL' : 'INFO';

            return (
              <motion.div
                key={t.id}
                role="status"
                initial={{ opacity: 0, y: -12, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8, scale: 0.96 }}
                transition={{ duration: 0.25, ease: CALM }}
                className={`adm-toast pointer-events-auto w-full ${
                  t.variant === 'error'
                    ? 'is-error'
                    : t.variant === 'success'
                      ? 'is-success'
                      : ''
                }`}
              >
                <Icon size={18} className="shrink-0" aria-hidden="true" />
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="font-mono text-[10px] font-semibold tracking-[0.12em] uppercase opacity-75">
                    {badge}
                  </span>
                  <span className="text-[13.5px] font-medium leading-snug break-words">
                    {t.message}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => dismiss(t.id)}
                  aria-label="Dismiss notification"
                >
                  <X size={14} aria-hidden="true" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}
