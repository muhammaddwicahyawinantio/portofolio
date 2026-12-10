import { createContext, useContext } from 'react';

export interface ToastContextValue {
  success: (msg: string) => void;
  error: (msg: string) => void;
}

export const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    return { success: () => {}, error: () => {} };
  }
  return ctx;
}
