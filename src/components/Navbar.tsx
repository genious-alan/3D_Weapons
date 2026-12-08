import { useState, type ReactNode } from 'react';
import { Menu, Moon, ShoppingCart, Sun, X } from 'lucide-react';
import { useApp } from '../context/useApp';
import { useTheme } from '../context/useTheme';
import { useToast } from '../context/useToast';
import type { Navigate, Route } from '../types/navigation';
import { BrandLogo } from './BrandLogo';
import { ProfileSwitcher } from './ProfileSwitcher';

/* ---------------------------------------------------------------
   Barre de navigation principale fixe (Desktop + Tiroir Burger Mobile).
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
  const { utilisateur, panier, weapons } = useApp();
  const { theme, toggleTheme } = useTheme();
  const { toastWarning } = useToast();
  const [menuMobileOuvert, setMenuMobileOuvert] = useState(false);

  const nombreArticles = panier.reduce((total, item) => total + item.quantite, 0);
  const estArmurier = utilisateur?.role === 'ARMORER';

  const naviguerEtFermer = (cible: Route) => {
    setMenuMobileOuvert(false);
    onNavigate(cible);
  };

  const ouvrirNavigation3D = () => {
    setMenuMobileOuvert(false);
    if (route.page === 'produit') return;
    const armesVisibles = weapons.filter((w) => w.visible !== false);
    const premiereArme =
      armesVisibles.find((w) => `${w.nom} ${w.reference}`.toLowerCase().includes('flare')) ??
      armesVisibles[0];
    if (!premiereArme) {
      toastWarning('Aucune arme disponible pour la navigation 3D.');
      return;
    }
    onNavigate({ page: 'produit', weaponId: premiereArme.id });
  };

  const classeLienMobile = (actif: boolean) =>
    `flex min-h-11 w-full items-center justify-between rounded-xl px-4 text-sm font-medium transition-colors ${
      actif
        ? 'bg-ink text-paper'
        : 'text-ink/85 hover:bg-surface dark:hover:bg-[#141416]'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-border-subtle bg-paper/95 shadow-[0_1px_3px_rgba(10,10,10,0.06)] backdrop-blur-md dark:border-[#2C2C32] dark:shadow-[0_1px_0_rgba(255,255,255,0.04)]">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 md:py-3.5">
        {/* Gauche : Logo fixe toujours visible */}
        <button
          type="button"
          onClick={() => naviguerEtFermer({ page: 'catalogue' })}
          aria-label="Accueil 3D weapons"
          className="shrink-0 transition-opacity hover:opacity-85"
        >
          <BrandLogo />
        </button>

        {/* Centre (Desktop >= md) : Liens de navigation */}
        <nav
          aria-label="Navigation principale"
          className="hidden flex-1 items-center justify-center gap-7 md:flex"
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

        {/* Droite : Actions toujours visibles + Burger sur mobile */}
        <div className="flex items-center gap-2">
          {/* Thème Jour/Nuit (Desktop) */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Activer le mode Jour' : 'Activer le mode Nuit'}
            title={theme === 'dark' ? 'Mode Jour' : 'Mode Nuit'}
            className="hidden size-10 items-center justify-center rounded-lg border border-border-subtle text-ink transition-colors hover:border-accent hover:text-accent md:flex dark:border-[#27272A]"
          >
            {theme === 'dark' ? (
              <Sun className="size-4" aria-hidden />
            ) : (
              <Moon className="size-4" aria-hidden />
            )}
          </button>

          {/* Panier avec badge orange (toujours visible) */}
          <button
            type="button"
            onClick={() => naviguerEtFermer({ page: 'panier' })}
            aria-label={`Panier (${nombreArticles} article${nombreArticles > 1 ? 's' : ''})`}
            title="Panier & Devis"
            className={`relative flex size-10 items-center justify-center rounded-lg border transition-colors ${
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

          {/* Profil (Desktop) */}
          <div className="hidden md:block">
            <ProfileSwitcher />
          </div>

          {/* Bouton Menu Burger (Mobile < md) */}
          <button
            type="button"
            onClick={() => setMenuMobileOuvert((o) => !o)}
            aria-expanded={menuMobileOuvert}
            aria-label={menuMobileOuvert ? 'Fermer le menu' : 'Ouvrir le menu'}
            className="flex size-10 items-center justify-center rounded-lg border border-border-subtle text-ink transition-colors hover:border-accent hover:text-accent md:hidden dark:border-[#27272A]"
          >
            {menuMobileOuvert ? (
              <X className="size-5" aria-hidden />
            ) : (
              <Menu className="size-5" aria-hidden />
            )}
          </button>
        </div>
      </div>

      {/* Tiroir vertical Mobile (< md) */}
      {menuMobileOuvert && (
        <div className="border-t border-border-subtle bg-paper px-4 pb-5 pt-3 shadow-lg md:hidden dark:border-[#27272A] dark:bg-[#09090B]">
          <nav aria-label="Navigation mobile" className="flex flex-col gap-1.5">
            <button
              type="button"
              onClick={() => naviguerEtFermer({ page: 'catalogue' })}
              className={classeLienMobile(route.page === 'catalogue')}
            >
              <span>Catalogue</span>
            </button>

            <button
              type="button"
              onClick={ouvrirNavigation3D}
              className={classeLienMobile(route.page === 'produit')}
            >
              <span>Navigation 3D</span>
            </button>

            <button
              type="button"
              onClick={() => naviguerEtFermer({ page: 'panier' })}
              className={classeLienMobile(route.page === 'panier')}
            >
              <span>Devis</span>
              {nombreArticles > 0 && (
                <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-bold text-white">
                  {nombreArticles}
                </span>
              )}
            </button>

            {estArmurier && (
              <button
                type="button"
                onClick={() => naviguerEtFermer({ page: 'armurier' })}
                className={classeLienMobile(route.page === 'armurier')}
              >
                <span>Espace Armurier</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => naviguerEtFermer({ page: 'aide', tab: 'faq' })}
              className={classeLienMobile(route.page === 'aide')}
            >
              <span>Aide &amp; Contact</span>
            </button>
          </nav>

          {/* Contrôles secondaires : Mode Jour/Nuit & Profil */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle pt-4 dark:border-[#27272A]">
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-border-subtle px-3.5 text-xs font-semibold text-ink transition-colors hover:border-accent hover:text-accent dark:border-[#27272A]"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="size-4 text-accent" aria-hidden />
                  Mode Jour
                </>
              ) : (
                <>
                  <Moon className="size-4 text-accent" aria-hidden />
                  Mode Nuit
                </>
              )}
            </button>

            <ProfileSwitcher />
          </div>
        </div>
      )}
    </header>
  );
}
