import { PagePlaceholder } from '../components/PagePlaceholder';
import type { Navigate } from '../types/navigation';

/* ---------------------------------------------------------------
   Panier & Devis (provisoire).
   --------------------------------------------------------------- */

interface CartPageProps {
  onNavigate: Navigate;
}

export function CartPage({ onNavigate }: CartPageProps) {
  return (
    <PagePlaceholder
      surtitre="Panier & Devis"
      titre="Votre sélection"
      description="La gestion du panier et la génération de devis seront intégrées à une prochaine étape."
      onRetour={() => onNavigate({ page: 'catalogue' })}
    />
  );
}
