import type { ReactNode } from 'react';
import { Moon, ShoppingCart, Sun } from 'lucide-react';
import { useApp } from '../context/useApp';
import { useTheme } from '../context/useTheme';
import type { Navigate, Route } from '../types/navigation';
import { BrandLogo } from './BrandLogo';
import { ProfileSwitcher } from './ProfileSwitcher';

/* ---------------------------------------------------------------
   Barre de navigation principale fixe.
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
      className={`relative flex items-center gap-2 py-1 text-sm font-medium transition-colors hover:text-accent ${
        actif
          ? 'text-ink after:absolute after:inset-x-0 after:-bottom-px after:h-0.5 after:bg-accent'
          : 'text-ink/70'
      }`}
    >
      {children}
    </button>
  );
}

export function Navbar({ route, onNavigate }: NavbarProps) {
  const { utilisateur, panier } = useApp();
  const { theme, toggleTheme } = useTheme();

  const nombreArticles = panier.reduce((total, item) => total + item.quantite, 0);
  const estArmurier = utilisateur?.role === 'ARMORER';

  return (
    <header className="sticky top-0 z-40 border-b border-border-subtle bg-paper/95 backdrop-blur-sm dark:border-[#27272A]">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-6 py-3.5">
        {/* Gauche : Logo fixe */}
        <button
          type="button"
          onClick={() => onNavigate({ page: 'catalogue' })}
          aria-label="Accueil 3D weapons"
          className="transition-opacity hover:opacity-85"
        >
          <BrandLogo />
        </button>

        {/* Centre : Liens de navigation épurés */}
        <nav
          aria-label="Navigation principale"
          className="flex flex-1 flex-wrap items-center justify-center gap-8"
        >
          <LienNav
            actif={route.page === 'catalogue' || route.page === 'produit'}
            onClick={() => onNavigate({ page: 'catalogue' })}
          >
            Catalogue
          </LienNav>

          <LienNav actif={route.page === 'panier'} onClick={() => onNavigate({ page: 'panier' })}>
            Devis
          </LienNav>

          <LienNav
            actif={route.page === 'aide'}
            onClick={() => onNavigate({ page: 'aide', tab: 'faq' })}
          >
            Aide &amp; Contact
          </LienNav>

          {estArmurier && (
            <LienNav
              actif={route.page === 'armurier'}
              onClick={() => onNavigate({ page: 'armurier' })}
            >
              Espace Armurier
            </LienNav>
          )}
        </nav>

        {/* Droite : Mode Jour/Nuit, Panier avec pastille orange, Profil */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Activer le mode Jour' : 'Activer le mode Nuit'}
            title={theme === 'dark' ? 'Mode Jour' : 'Mode Nuit'}
            className="flex size-9 items-center justify-center rounded-lg border border-border-subtle text-ink transition-colors hover:border-accent hover:text-accent dark:border-[#27272A]"
          >
            {theme === 'dark' ? (
              <Sun className="size-4" aria-hidden />
            ) : (
              <Moon className="size-4" aria-hidden />
            )}
          </button>

          <button
            type="button"
            onClick={() => onNavigate({ page: 'panier' })}
            aria-label={`Panier (${nombreArticles} article${nombreArticles > 1 ? 's' : ''})`}
            title="Panier & Devis"
            className={`relative flex size-9 items-center justify-center rounded-lg border transition-colors ${
              route.page === 'panier'
                ? 'border-accent text-accent'
                : 'border-border-subtle text-ink hover:border-accent hover:text-accent dark:border-[#27272A]'
            }`}
          >
            <ShoppingCart className="size-4" aria-hidden />
            {nombreArticles > 0 && (
              <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-white">
                {nombreArticles}
              </span>
            )}
          </button>

          <ProfileSwitcher />
        </div>
      </div>
    </header>
  );
}
