import { PagePlaceholder } from '../components/PagePlaceholder';
import type { Navigate } from '../types/navigation';

/* ---------------------------------------------------------------
   Espace Armurier (provisoire).
   --------------------------------------------------------------- */

interface ArmorerPageProps {
  onNavigate: Navigate;
}

export function ArmorerPage({ onNavigate }: ArmorerPageProps) {
  return (
    <PagePlaceholder
      surtitre="Espace Armurier"
      titre="Gestion du catalogue"
      description="L'import de modèles .glb et le mapping de la nomenclature seront intégrés à une prochaine étape."
      onRetour={() => onNavigate({ page: 'catalogue' })}
    />
  );
}
