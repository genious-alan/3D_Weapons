import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ToastContext, type ToastContextValue, type ToastItem, type ToastVariant } from './useToast';

/* ---------------------------------------------------------------
   Provider des notifications flottantes (fermeture auto après 4s).
   --------------------------------------------------------------- */

const DUREE_AUTO_MS = 4000;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timers = useRef<Map<string, number>>(new Map());

  const dismissToast = useCallback((id: string) => {
    const timer = timers.current.get(id);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      timers.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (variant: ToastVariant, message: string, title?: string) => {
      const id = `toast-${crypto.randomUUID()}`;
      setToasts((prev) => [...prev.slice(-4), { id, variant, title, message }]);

      const timer = window.setTimeout(() => {
        timers.current.delete(id);
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, DUREE_AUTO_MS);

      timers.current.set(id, timer);
    },
    [],
  );

  const toastSuccess = useCallback(
    (message: string, title?: string) => notify('success', message, title),
    [notify],
  );

  const toastWarning = useCallback(
    (message: string, title?: string) => notify('warning', message, title),
    [notify],
  );

  const toastError = useCallback(
    (message: string, title?: string) => notify('error', message, title),
    [notify],
  );

  useEffect(() => {
    const currentTimers = timers.current;
    return () => {
      currentTimers.forEach((timer) => window.clearTimeout(timer));
      currentTimers.clear();
    };
  }, []);

  const value = useMemo<ToastContextValue>(
    () => ({ toasts, notify, toastSuccess, toastWarning, toastError, dismissToast }),
    [toasts, notify, toastSuccess, toastWarning, toastError, dismissToast],
  );

  return <ToastContext.Provider value={value}>{children}</ToastContext.Provider>;
}
