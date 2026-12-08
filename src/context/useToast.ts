import { createContext, useContext } from 'react';

/* ---------------------------------------------------------------
   Définition du système de notifications flottantes (Toasts).
   --------------------------------------------------------------- */

export type ToastVariant = 'success' | 'warning' | 'error';

export interface ToastItem {
  id: string;
  variant: ToastVariant;
  title?: string;
  message: string;
}

export interface ToastContextValue {
  toasts: ToastItem[];
  notify: (variant: ToastVariant, message: string, title?: string) => void;
  toastSuccess: (message: string, title?: string) => void;
  toastWarning: (message: string, title?: string) => void;
  toastError: (message: string, title?: string) => void;
  dismissToast: (id: string) => void;
}

export const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast doit être utilisé à l'intérieur de <ToastProvider>.");
  }
  return ctx;
}
