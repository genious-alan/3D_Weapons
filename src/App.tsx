import { useCallback, useState } from 'react';
import { Navbar } from './components/Navbar';
import { useApp } from './context/useApp';
import { ArmorerPage } from './pages/ArmorerPage';
import { CartAndQuotePage } from './pages/CartAndQuotePage';
import { CatalogPage } from './pages/CatalogPage';
import { WeaponDetailPage } from './pages/WeaponDetailPage';
import type { Navigate, Route } from './types/navigation';

/* ---------------------------------------------------------------
   Composant racine : mise en page globale et routage interne.
   --------------------------------------------------------------- */

function App() {
  const { utilisateur } = useApp();
  const [route, setRoute] = useState<Route>({ page: 'catalogue' });

  const naviguer = useCallback<Navigate>((nouvelleRoute) => {
    setRoute(nouvelleRoute);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // L'Espace Armurier n'est accessible qu'avec le rôle ARMORER.
  const routeEffective: Route =
    route.page === 'armurier' && utilisateur?.role !== 'ARMORER' ? { page: 'catalogue' } : route;

  const renduPage = () => {
    switch (routeEffective.page) {
      case 'catalogue':
        return <CatalogPage onNavigate={naviguer} />;
      case 'produit':
        return <WeaponDetailPage weaponId={routeEffective.weaponId} onNavigate={naviguer} />;
      case 'panier':
        return <CartAndQuotePage onNavigate={naviguer} />;
      case 'armurier':
        return <ArmorerPage onNavigate={naviguer} />;
    }
  };

  return (
    <div className="flex min-h-svh flex-col bg-paper text-ink">
      <Navbar route={routeEffective} onNavigate={naviguer} />
      <main className="flex-1">{renduPage()}</main>
      <footer className="border-t border-ink">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-6 py-5 text-xs text-ink/60">
          <span className="font-serif text-sm font-semibold tracking-[0.18em] text-ink">3D WEAPONS</span>
          <span>Plateforme de démonstration — Groupe 207</span>
        </div>
      </footer>
    </div>
  );
}

export default App;
