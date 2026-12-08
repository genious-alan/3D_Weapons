import { AlertTriangle, CheckCircle2, X, XCircle } from 'lucide-react';
import { useToast, type ToastVariant } from '../context/useToast';

/* ---------------------------------------------------------------
   Conteneur global des notifications flottantes (en haut à droite).
   --------------------------------------------------------------- */

const STYLES_VARIANTE: Record<
  ToastVariant,
  { bordure: string; icone: string; titreDefaut: string }
> = {
  success: {
    bordure: 'border-emerald-600 dark:border-emerald-500',
    icone: 'text-emerald-600 dark:text-emerald-400',
    titreDefaut: 'Succès',
  },
  warning: {
    bordure: 'border-amber-500 dark:border-amber-400',
    icone: 'text-amber-600 dark:text-amber-400',
    titreDefaut: 'Avertissement',
  },
  error: {
    bordure: 'border-red-600 dark:border-red-500',
    icone: 'text-red-600 dark:text-red-400',
    titreDefaut: 'Erreur',
  },
};

function IconeVariante({ variant, className }: { variant: ToastVariant; className: string }) {
  if (variant === 'success') return <CheckCircle2 className={className} aria-hidden />;
  if (variant === 'warning') return <AlertTriangle className={className} aria-hidden />;
  return <XCircle className={className} aria-hidden />;
}

export function ToastContainer() {
  const { toasts, dismissToast } = useToast();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-label="Notifications"
      className="no-print pointer-events-none fixed inset-x-3 top-20 z-50 flex flex-col gap-2.5 sm:inset-x-auto sm:right-4 sm:w-full sm:max-w-sm"
    >
      {toasts.map((toast) => {
        const style = STYLES_VARIANTE[toast.variant];
        return (
          <div
            key={toast.id}
            role={toast.variant === 'error' ? 'alert' : 'status'}
            className={`pointer-events-auto flex items-start gap-3 border border-l-4 bg-paper px-4 py-3 text-ink shadow-md transition-all ${style.bordure}`}
          >
            <IconeVariante variant={toast.variant} className={`mt-0.5 size-4 shrink-0 ${style.icone}`} />

            <div className="min-w-0 flex-1 text-xs leading-relaxed">
              <p className="font-semibold">{toast.title ?? style.titreDefaut}</p>
              <p className="mt-0.5 text-ink/80">{toast.message}</p>
            </div>

            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Fermer la notification"
              className="shrink-0 p-0.5 text-ink/50 transition-colors hover:text-ink"
            >
              <X className="size-3.5" aria-hidden />
            </button>
          </div>
        );
      })}
    </div>
  );
}
