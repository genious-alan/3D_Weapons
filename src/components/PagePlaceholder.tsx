import type { ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';

/* ---------------------------------------------------------------
   Gabarit provisoire pour les pages encore en développement.
   --------------------------------------------------------------- */

interface PagePlaceholderProps {
  surtitre: string;
  titre: string;
  description: string;
  onRetour?: () => void;
  children?: ReactNode;
}

export function PagePlaceholder({ surtitre, titre, description, onRetour, children }: PagePlaceholderProps) {
  return (
    <div className="mx-auto max-w-7xl px-6 py-12">
      {onRetour && (
        <button
          type="button"
          onClick={onRetour}
          className="mb-8 flex items-center gap-2 text-sm font-medium text-ink/70 hover:text-accent-dark"
        >
          <ArrowLeft className="size-4" aria-hidden />
          Retour au catalogue
        </button>
      )}
      <header className="border-b border-ink pb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-accent-dark">{surtitre}</p>
        <h1 className="mt-3 text-4xl font-bold md:text-5xl">{titre}</h1>
      </header>
      <div className="mt-8 border border-dashed border-ink px-6 py-16 text-center">
        <p className="text-sm text-ink/60">{description}</p>
        {children}
      </div>
    </div>
  );
}
