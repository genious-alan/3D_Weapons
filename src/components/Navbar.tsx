import type { ReactNode } from 'react';
import { useApp } from '../context/useApp';
import type { Navigate, Route } from '../types/navigation';
import { ProfileSwitcher } from './ProfileSwitcher';

/* ---------------------------------------------------------------
   Barre de navigation principale.
   --------------------------------------------------------------- */

interface NavbarProps {
  route: Route;
  onNavigate: Navigate;
}

interface LienNavProps {
  actif: boolean;
  onClick: () => void;
  children: ReactNode;
}

function LienNav({ actif, onClick, children }: LienNavProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={actif ? 'page' : undefined}
      className={`relative flex items-center gap-2 py-1 text-sm font-medium transition-colors hover:text-accent-dark ${
        actif ? 'after:absolute after:inset-x-0 after:-bottom-px after:h-px after:bg-ink' : 'text-ink/70'
      }`}
    >
      {children}
    </button>
  );
}

export function Navbar({ route, onNavigate }: NavbarProps) {
  const { utilisateur, panier } = useApp();
  const nombreArticles = panier.reduce((total, item) => total + item.quantite, 0);
  const estArmurier = utilisateur?.role === 'ARMORER';

  return (
    <header className="sticky top-0 z-40 border-b border-ink bg-paper">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-10 gap-y-3 px-6 py-4">
        <button
          type="button"
          onClick={() => onNavigate({ page: 'catalogue' })}
          className="font-serif text-2xl font-bold tracking-[0.18em]"
        >
          3D WEAPONS
        </button>

        <nav aria-label="Navigation principale" className="flex flex-1 items-center gap-8">
          <LienNav
            actif={route.page === 'catalogue' || route.page === 'produit'}
            onClick={() => onNavigate({ page: 'catalogue' })}
          >
            Catalogue
          </LienNav>

          <LienNav actif={route.page === 'panier'} onClick={() => onNavigate({ page: 'panier' })}>
            Panier &amp; Devis
            {nombreArticles > 0 && (
              <span
                className="flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1.5 text-[11px] font-semibold text-paper"
                aria-label={`${nombreArticles} article${nombreArticles > 1 ? 's' : ''} dans le panier`}
              >
                {nombreArticles}
              </span>
            )}
          </LienNav>

          {estArmurier && (
            <LienNav actif={route.page === 'armurier'} onClick={() => onNavigate({ page: 'armurier' })}>
              Espace Armurier
            </LienNav>
          )}
        </nav>

        <ProfileSwitcher />
      </div>
    </header>
  );
}
