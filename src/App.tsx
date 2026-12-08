import { useCallback, useState } from 'react';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { ToastContainer } from './components/ToastContainer';
import { useApp } from './context/useApp';
import { ArmorerPage } from './pages/ArmorerPage';
import { CartAndQuotePage } from './pages/CartAndQuotePage';
import { CatalogPage } from './pages/CatalogPage';
import { HelpAndLegalPage } from './pages/HelpAndLegalPage';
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
      case 'aide':
        return <HelpAndLegalPage activeTab={routeEffective.tab ?? 'faq'} onNavigate={naviguer} />;
    }
  };

  return (
    <div className="flex min-h-svh flex-col overflow-x-hidden bg-canvas text-ink">
      <Navbar route={routeEffective} onNavigate={naviguer} />
      <ToastContainer />
      <main className="flex-1">{renduPage()}</main>
      <Footer onNavigate={naviguer} />
    </div>
  );
}

export default App;
