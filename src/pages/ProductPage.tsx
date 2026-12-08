import { lazy, Suspense, useState } from 'react';
import { ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import { PagePlaceholder } from '../components/PagePlaceholder';
import { useApp } from '../context/useApp';
import type { Weapon } from '../types/domain';
import type { Navigate } from '../types/navigation';
import { formaterPrix } from '../utils/format';

/* ---------------------------------------------------------------
   Fiche produit 3D (intégration provisoire du visualiseur ;
   la nomenclature synchronisée sera ajoutée à l'étape suivante).
   --------------------------------------------------------------- */

interface ProductPageProps {
  weaponId: string;
  onNavigate: Navigate;
}

/* Le moteur 3D (Three.js) est chargé à la demande : le catalogue reste léger. */
const WeaponViewer3D = lazy(() =>
  import('../components/WeaponViewer3D').then((module) => ({ default: module.WeaponViewer3D })),
);

function ChargementVisualiseur() {
  return (
    <div className="flex h-full items-center justify-center border border-ink bg-[#FAFAFA]">
      <p className="border border-ink bg-paper px-3 py-1.5 text-xs font-medium">Chargement du moteur 3D…</p>
    </div>
  );
}

function FicheProduit({ weapon, onRetour }: { weapon: Weapon; onRetour: () => void }) {
  const [etape, setEtape] = useState(0);
  const [pieceSelectionneeId, setPieceSelectionneeId] = useState<string | null>(null);
  const total = weapon.pieces.length;
  const pieceSelectionnee = weapon.pieces.find((p) => p.id === pieceSelectionneeId);

  const changerEtape = (nouvelle: number) => {
    setEtape(Math.min(Math.max(nouvelle, 0), total));
    setPieceSelectionneeId(null);
  };

  const boutonSecondaire =
    'flex items-center gap-2 border border-ink px-4 py-2 text-sm font-medium transition-colors hover:bg-ink hover:text-paper disabled:pointer-events-none disabled:opacity-30';

  return (
    <div className="mx-auto max-w-7xl px-6 py-10">
      <button type="button" onClick={onRetour} className="mb-6 flex items-center gap-2 text-sm font-medium text-ink/70 hover:text-accent-dark">
        <ChevronLeft className="size-4" aria-hidden />
        Retour au catalogue
      </button>

      <header className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-ink pb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-accent-dark">
            {weapon.categorie} · Réf. {weapon.reference}
          </p>
          <h1 className="mt-2 text-4xl font-bold md:text-5xl">{weapon.nom}</h1>
        </div>
        <p className="text-xl font-semibold">
          {weapon.statut === 'Sur devis' ? 'Sur devis' : formaterPrix(weapon.prixBase)}
        </p>
      </header>

      <div className="h-[560px]">
        <Suspense fallback={<ChargementVisualiseur />}>
          <WeaponViewer3D
            key={weapon.id}
            weapon={weapon}
            currentStep={etape}
            onStepChange={changerEtape}
            onSelectPart={(piece) => setPieceSelectionneeId(piece.id)}
            selectedPartId={pieceSelectionneeId}
          />
        </Suspense>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button type="button" className={boutonSecondaire} onClick={() => changerEtape(etape - 1)} disabled={etape === 0}>
          <ChevronLeft className="size-4" aria-hidden />
          Pièce précédente
        </button>
        <button
          type="button"
          className="flex items-center gap-2 bg-accent px-4 py-2 text-sm font-semibold text-paper transition-colors hover:bg-accent-dark disabled:pointer-events-none disabled:opacity-30"
          onClick={() => changerEtape(etape + 1)}
          disabled={etape === total}
        >
          Pièce suivante
          <ChevronRight className="size-4" aria-hidden />
        </button>
        <button type="button" className={boutonSecondaire} onClick={() => changerEtape(0)} disabled={etape === 0}>
          <RotateCcw className="size-4" aria-hidden />
          Réinitialiser
        </button>

        {pieceSelectionnee && (
          <p className="ml-auto text-sm">
            Pièce sélectionnée : <span className="font-semibold">{pieceSelectionnee.nomPiece}</span>{' '}
            <span className="font-mono text-xs text-ink/60">({pieceSelectionnee.meshName})</span>
          </p>
        )}
      </div>
    </div>
  );
}

export function ProductPage({ weaponId, onNavigate }: ProductPageProps) {
  const { weapons } = useApp();
  const weapon = weapons.find((w) => w.id === weaponId);
  const retour = () => onNavigate({ page: 'catalogue' });

  if (!weapon) {
    return (
      <PagePlaceholder
        surtitre="Fiche produit"
        titre="Arme introuvable"
        description="Cette arme n'existe pas ou a été retirée du catalogue."
        onRetour={retour}
      />
    );
  }

  return <FicheProduit key={weapon.id} weapon={weapon} onRetour={retour} />;
}
