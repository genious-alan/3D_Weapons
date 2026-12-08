import { lazy, Suspense, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  Lock,
  Plus,
  ShoppingCart,
} from 'lucide-react';
import { PagePlaceholder } from '../components/PagePlaceholder';
import { useApp } from '../context/useApp';
import { useToast } from '../context/useToast';
import type { Weapon, WeaponPart } from '../types/domain';
import type { Navigate } from '../types/navigation';
import { formaterPrix } from '../utils/format';

/* ---------------------------------------------------------------
   Fiche Produit & Explorateur 3D (65 % Scène 3D / 35 % Nomenclature).
   --------------------------------------------------------------- */

const WeaponViewer3D = lazy(() =>
  import('../components/WeaponViewer3D').then((module) => ({ default: module.WeaponViewer3D })),
);

interface WeaponDetailPageProps {
  weaponId: string;
  onNavigate: Navigate;
}

function ChargementVisualiseur() {
  return (
    <div className="flex h-[340px] items-center justify-center rounded-2xl border border-border-subtle bg-surface sm:h-[440px] lg:h-[560px] dark:border-[#27272A]">
      <p className="rounded-lg border border-border-subtle bg-paper px-4 py-2 text-xs font-medium text-ink">
        Chargement de l&apos;explorateur 3D…
      </p>
    </div>
  );
}

interface FicheDetailleeProps {
  weapon: Weapon;
  onRetour: () => void;
}

function FicheDetaillee({ weapon, onRetour }: FicheDetailleeProps) {
  const { ajouterArmeAuPanier, ajouterPieceAuPanier } = useApp();
  const { toastSuccess, toastWarning, toastError } = useToast();

  const totalPieces = weapon.pieces.length;
  const surDevis = weapon.statut === 'Sur devis';

  // Par défaut à l'étape 1 si des pièces existent pour montrer immédiatement l'inspection active.
  const [etape, setEtape] = useState(totalPieces > 0 ? 1 : 0);
  // Accordéon indépendant pour consulter la description d'autres pièces sans quitter l'étape active.
  const [accordeonOuvertId, setAccordeonOuvertId] = useState<string | null>(null);

  const pieceActive: WeaponPart | undefined = etape > 0 ? weapon.pieces[etape - 1] : undefined;

  const changerEtape = (nouvelleEtape: number) => {
    setEtape(Math.min(Math.max(nouvelleEtape, 0), totalPieces));
  };

  const auClicPiece3D = (piece: WeaponPart) => {
    const index = weapon.pieces.findIndex((p) => p.id === piece.id);
    if (index !== -1) changerEtape(index + 1);
  };

  const ajouterArmeComplete = () => {
    const resultat = ajouterArmeAuPanier(weapon);
    if (!resultat.ok) {
      toastError(resultat.erreur, 'Ajout impossible');
      return;
    }
    if (surDevis) {
      toastWarning(`« ${weapon.nom} » ajoutée au panier (tarif sur devis).`, 'Article sur devis');
    } else {
      toastSuccess(`« ${weapon.nom} » ajoutée au panier.`, 'Panier mis à jour');
    }
  };

  const ajouterPiece = (piece: WeaponPart) => {
    const resultat = ajouterPieceAuPanier(weapon, piece);
    if (!resultat.ok) {
      if (!piece.remplacable) {
        toastWarning(resultat.erreur, 'Pièce fixe');
      } else {
        toastError(resultat.erreur, 'Ajout impossible');
      }
      return;
    }
    if (surDevis) {
      toastWarning(`Pièce « ${piece.nomPiece} » ajoutée (sur devis).`, 'Article sur devis');
    } else {
      toastSuccess(`Pièce « ${piece.nomPiece} » ajoutée au panier.`, 'Pièce ajoutée');
    }
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6">
      {/* Barre supérieure discrète */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onRetour}
          className="inline-flex items-center gap-2 rounded-lg border border-border-subtle bg-paper px-3.5 py-1.5 text-xs font-medium text-ink transition-colors hover:border-accent hover:text-accent dark:border-[#27272A]"
        >
          <ArrowLeft className="size-3.5" aria-hidden />
          Retour au catalogue
        </button>

        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-ink/55">
          3D WEAPONS // EXPLORATEUR 3D · RÉF. {weapon.reference}
        </p>
      </div>

      {/* Mise en page 2 colonnes : empilée sur mobile, 65/35 sur desktop */}
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        {/* ---------------- Colonne gauche (65 %) : Scène 3D + Capsule flottante ---------------- */}
        <section
          aria-label="Explorateur 3D interactif"
          className="w-full lg:sticky lg:top-20 lg:w-[65%]"
        >
          <div className="h-[340px] sm:h-[440px] lg:h-[560px]">
            <Suspense fallback={<ChargementVisualiseur />}>
              <WeaponViewer3D
                key={weapon.id}
                weapon={weapon}
                currentStep={etape}
                onStepChange={changerEtape}
                onSelectPart={auClicPiece3D}
                selectedPartId={pieceActive?.id ?? null}
              />
            </Suspense>
          </div>
        </section>

        {/* ---------------- Colonne droite (35 %) : Nomenclature ergonomique ---------------- */}
        <aside
          aria-label="Nomenclature technique"
          className="flex w-full flex-col gap-5 rounded-2xl border border-border-subtle bg-paper p-4 sm:p-5 lg:w-[35%] dark:border-[#27272A] dark:bg-[#141416]"
        >
          {/* En-tête de l'arme */}
          <header className="border-b border-border-subtle pb-4 dark:border-[#27272A]">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md border border-border-subtle bg-surface px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-ink/75 dark:border-[#27272A] dark:bg-[#09090B]">
                {weapon.categorie}
              </span>
              <span
                className={`rounded-md px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                  surDevis
                    ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                    : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                }`}
              >
                {weapon.statut}
              </span>
            </div>

            <h1 className="mt-2.5 font-sans text-xl font-extrabold uppercase tracking-wide text-ink">
              {weapon.nom}
            </h1>

            <div className="mt-1 flex items-baseline justify-between gap-2">
              <p className="text-xs text-ink/60">
                Modèle 3D interactif · {totalPieces} pièce{totalPieces > 1 ? 's' : ''}
              </p>
              <p className="text-sm font-bold text-ink">
                {surDevis ? 'Sur devis' : formaterPrix(weapon.prixBase)}
              </p>
            </div>

            <button
              type="button"
              onClick={ajouterArmeComplete}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg border border-border-subtle bg-surface px-4 py-2 text-xs font-semibold text-ink transition-colors hover:border-accent hover:text-accent dark:border-[#27272A] dark:bg-[#09090B]"
            >
              <ShoppingCart className="size-3.5" aria-hidden />
              Ajouter l&apos;arme complète au panier
            </button>
          </header>

          {/* Carte d'inspection de la pièce active (encadrée en orange #F97316) */}
          <section aria-label="Pièce active" className="space-y-3">
            <div className="rounded-xl border-2 border-accent bg-[#141416] p-4 text-white shadow-sm">
              {pieceActive ? (
                <div className="space-y-3">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-white/55">
                      Nom de la pièce · Étape {etape}/{totalPieces}
                    </p>
                    <h2 className="mt-0.5 font-sans text-base font-bold text-accent">
                      {pieceActive.nomPiece}
                    </h2>
                  </div>

                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-white/55">
                      Description du rôle
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-white/90">
                      {pieceActive.roleDescription}
                    </p>
                  </div>

                  <div className="flex items-center justify-between border-t border-white/10 pt-3 text-xs">
                    <div>
                      <span className="text-[10px] uppercase tracking-wider text-white/55">
                        Statut
                      </span>
                      <p className="mt-0.5 font-semibold text-white">
                        {pieceActive.remplacable ? 'Remplaçable' : 'Fixe'}
                      </p>
                    </div>

                    <div className="text-right">
                      <span className="text-[10px] uppercase tracking-wider text-white/55">
                        Prix unitaire
                      </span>
                      <p className="mt-0.5 font-bold text-white">
                        {surDevis ? 'Sur devis' : formaterPrix(pieceActive.prixUnitaire)}
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="py-2 text-center">
                  <p className="text-xs font-semibold text-accent">Arme assemblée</p>
                  <p className="mt-1 text-xs text-white/75">
                    Cliquez sur « Pièce suivante » ou sélectionnez un composant ci-dessous pour
                    l&apos;inspecter en détail.
                  </p>
                </div>
              )}
            </div>

            {pieceActive && (
              pieceActive.remplacable ? (
                <button
                  type="button"
                  onClick={() => ajouterPiece(pieceActive)}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-dark"
                >
                  <Plus className="size-4" aria-hidden />
                  Ajouter cette pièce
                </button>
              ) : (
                <div className="flex items-center justify-center gap-2 rounded-lg border border-border-subtle bg-surface px-4 py-2 text-xs font-medium text-ink/60 dark:border-[#27272A] dark:bg-[#09090B]">
                  <Lock className="size-3.5" aria-hidden />
                  Pièce fixe — non vendue séparément
                </div>
              )
            )}
          </section>

          {/* Liste complète des pièces en accordéon déroulable */}
          <section aria-label="Liste complète des composants">
            <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-ink/55">
              Composants ({totalPieces})
            </p>

            <ul className="space-y-2">
              {weapon.pieces.map((piece, index) => {
                const numero = String(index + 1).padStart(2, '0');
                const estActive = pieceActive?.id === piece.id;
                const estOuvert = accordeonOuvertId === piece.id;

                return (
                  <li
                    key={piece.id}
                    className={`overflow-hidden rounded-xl border transition-colors ${
                      estActive
                        ? 'border-accent bg-accent/5'
                        : 'border-border-subtle bg-paper hover:border-ink/35 dark:border-[#27272A] dark:bg-[#09090B]/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 px-3 py-2.5">
                      {/* Clic principal : synchronise l'étape 3D + ouvre/ferme la ligne */}
                      <button
                        type="button"
                        onClick={() => {
                          changerEtape(index + 1);
                          setAccordeonOuvertId((id) => (id === piece.id ? null : piece.id));
                        }}
                        className="flex min-w-0 flex-1 items-center gap-2 text-left"
                      >
                        <span className="font-mono text-xs font-semibold text-ink/50">
                          {numero}.
                        </span>
                        <span className="truncate text-xs font-semibold text-ink">
                          {piece.nomPiece}
                        </span>
                        {estActive && (
                          <span className="shrink-0 font-mono text-[10px] font-bold uppercase text-accent">
                            [SÉLECTIONNÉ]
                          </span>
                        )}
                      </button>

                      {/* Statut + bouton chevron indépendant (lire sans quitter l'étape 3D) */}
                      <div className="flex shrink-0 items-center gap-1.5">
                        {piece.remplacable ? (
                          <Check className="size-3.5 text-emerald-600 dark:text-emerald-400" aria-label="Remplaçable" />
                        ) : (
                          <Lock className="size-3.5 text-ink/45" aria-label="Fixe" />
                        )}

                        <button
                          type="button"
                          onClick={() =>
                            setAccordeonOuvertId((id) => (id === piece.id ? null : piece.id))
                          }
                          aria-expanded={estOuvert}
                          aria-label={`Afficher les détails de ${piece.nomPiece}`}
                          className="rounded p-1 text-ink/50 transition-colors hover:bg-surface hover:text-ink"
                        >
                          <ChevronDown
                            className={`size-3.5 transition-transform ${estOuvert ? 'rotate-180' : ''}`}
                            aria-hidden
                          />
                        </button>
                      </div>
                    </div>

                    {/* Contenu accordéon déroulé */}
                    {estOuvert && (
                      <div className="border-t border-border-subtle bg-surface/70 px-3 py-2.5 text-xs dark:border-[#27272A] dark:bg-[#09090B]/70">
                        <p className="leading-relaxed text-ink/75">{piece.roleDescription}</p>
                        <div className="mt-2 flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-medium text-ink/65">
                            Statut :{' '}
                            <strong className="text-ink">
                              {piece.remplacable ? 'Remplaçable' : 'Fixe'}
                            </strong>
                          </span>
                          <span className="font-semibold text-ink">
                            {surDevis ? 'Sur devis' : formaterPrix(piece.prixUnitaire)}
                          </span>
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        </aside>
      </div>
    </div>
  );
}

export function WeaponDetailPage({ weaponId, onNavigate }: WeaponDetailPageProps) {
  const { weapons, utilisateur } = useApp();
  const weapon = weapons.find((w) => w.id === weaponId);
  const retour = () => onNavigate({ page: 'catalogue' });

  if (!weapon || (weapon.visible === false && utilisateur?.role !== 'ARMORER')) {
    return (
      <PagePlaceholder
        surtitre="Fiche produit"
        titre="Arme indisponible"
        description="Cette arme est actuellement masquée du catalogue (maintenance ou rupture) ou introuvable."
        onRetour={retour}
      />
    );
  }

  return <FicheDetaillee key={weapon.id} weapon={weapon} onRetour={retour} />;
}
