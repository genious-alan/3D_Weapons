import { lazy, Suspense, useEffect, useState, type MouseEvent } from 'react';
import { ArrowLeft, Check, ChevronDown, ChevronLeft, ChevronRight, Plus, RotateCcw, ShoppingCart } from 'lucide-react';
import { PagePlaceholder } from '../components/PagePlaceholder';
import { useApp } from '../context/useApp';
import { useToast } from '../context/useToast';
import type { Weapon, WeaponPart } from '../types/domain';
import type { Navigate } from '../types/navigation';
import { formaterPrix } from '../utils/format';

/* ---------------------------------------------------------------
   Page Fiche Produit détaillée :
   Visualiseur 3D interactif (65 %) + Panneau technique et
   nomenclature synchronisée en bidirectionnel (35 %).
   --------------------------------------------------------------- */

interface WeaponDetailPageProps {
  weaponId: string;
  onNavigate: Navigate;
}

type RetourAction = { cible: string; type: 'succes' | 'erreur'; message: string } | null;

/* Chargement à la demande du moteur Three.js pour garder le catalogue léger. */
const WeaponViewer3D = lazy(() =>
  import('../components/WeaponViewer3D').then((module) => ({ default: module.WeaponViewer3D })),
);

function ChargementVisualiseur() {
  return (
    <div className="flex h-full min-h-[520px] items-center justify-center border border-ink bg-[#FAFAFA]">
      <p className="border border-ink bg-paper px-3 py-1.5 text-xs font-medium">Chargement du moteur 3D…</p>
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
  const [etape, setEtape] = useState(0);
  const [retour, setRetour] = useState<RetourAction>(null);

  const totalPieces = weapon.pieces.length;
  const surDevis = weapon.statut === 'Sur devis';
  const pieceActive: WeaponPart | undefined = etape > 0 ? weapon.pieces[etape - 1] : undefined;

  // Efface automatiquement le message de confirmation après 2,5 secondes.
  useEffect(() => {
    if (!retour) return;
    const minuterie = window.setTimeout(() => setRetour(null), 2500);
    return () => window.clearTimeout(minuterie);
  }, [retour]);

  const changerEtape = (nouvelleEtape: number) => {
    setEtape(Math.min(Math.max(nouvelleEtape, 0), totalPieces));
  };

  // Clic sur une pièce dans la scène 3D -> déplace la cinématique à l'étape correspondante.
  const auClicPiece3D = (piece: WeaponPart) => {
    const index = weapon.pieces.findIndex((p) => p.id === piece.id);
    if (index !== -1) changerEtape(index + 1);
  };

  const ajouterArmeComplete = () => {
    const resultat = ajouterArmeAuPanier(weapon);
    if (!resultat.ok) {
      setRetour({ cible: 'arme', type: 'erreur', message: resultat.erreur });
      toastError(resultat.erreur, 'Ajout impossible');
      return;
    }
    setRetour({ cible: 'arme', type: 'succes', message: 'Arme complète ajoutée au panier.' });
    if (surDevis) {
      toastWarning(`« ${weapon.nom} » ajoutée au panier (tarif sur devis).`, 'Article sur devis');
    } else {
      toastSuccess(`« ${weapon.nom} » ajoutée au panier.`, 'Panier mis à jour');
    }
  };

  const ajouterPiece = (evenement: MouseEvent<HTMLButtonElement>, piece: WeaponPart) => {
    evenement.stopPropagation();
    const resultat = ajouterPieceAuPanier(weapon, piece);
    if (!resultat.ok) {
      setRetour({ cible: piece.id, type: 'erreur', message: resultat.erreur });
      if (!piece.remplacable) {
        toastWarning(resultat.erreur, 'Pièce non remplaçable');
      } else {
        toastError(resultat.erreur, 'Ajout impossible');
      }
      return;
    }
    setRetour({ cible: piece.id, type: 'succes', message: `« ${piece.nomPiece} » ajoutée au panier.` });
    if (surDevis) {
      toastWarning(`Pièce « ${piece.nomPiece} » ajoutée (sur devis).`, 'Article sur devis');
    } else {
      toastSuccess(`Pièce « ${piece.nomPiece} » ajoutée au panier.`, 'Panier mis à jour');
    }
  };

  const classeBoutonSecondaire =
    'flex items-center justify-center gap-2 border border-ink bg-paper px-3.5 py-2 text-sm font-medium transition-colors hover:bg-ink hover:text-paper disabled:pointer-events-none disabled:opacity-30';

  return (
    <div className="mx-auto max-w-7xl px-6 py-8">
      {/* Bouton de retour */}
      <button
        type="button"
        onClick={onRetour}
        className="mb-6 inline-flex items-center gap-2 border border-ink px-3.5 py-1.5 text-sm font-medium transition-colors hover:bg-ink hover:text-paper"
      >
        <ArrowLeft className="size-4" aria-hidden />
        Retour au catalogue
      </button>

      {/* Mise en page 2 colonnes : 65 % Visualiseur 3D / 35 % Panneau technique */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[65fr_35fr] lg:items-start">
        {/* Colonne gauche : Visualiseur 3D + barre de contrôle */}
        <section aria-label="Visualiseur 3D et contrôles de cinématique" className="flex flex-col gap-4">
          <div className="h-[520px] min-h-[520px] lg:h-[580px]">
            <Suspense fallback={<ChargementVisualiseur />}>
              <WeaponViewer3D
                key={weapon.id}
                weapon={weapon}
                currentStep={etape}
                onStepChange={changerEtape}
                onSelectPart={auClicPiece3D}
                selectedPartId={pieceActive?.id ?? null}
                className="min-h-[520px]"
              />
            </Suspense>
          </div>

          {/* Barre de contrôle de la cinématique */}
          <div className="flex flex-col gap-3 border border-ink bg-paper p-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => changerEtape(etape - 1)}
                disabled={etape === 0}
                className={classeBoutonSecondaire}
              >
                <ChevronLeft className="size-4" aria-hidden />
                Pièce précédente
              </button>

              <button
                type="button"
                onClick={() => changerEtape(etape + 1)}
                disabled={etape === totalPieces}
                className="flex items-center justify-center gap-2 bg-accent px-4 py-2 text-sm font-semibold text-paper transition-colors hover:bg-accent-dark disabled:pointer-events-none disabled:opacity-30"
              >
                Pièce suivante
                <ChevronRight className="size-4" aria-hidden />
              </button>

              <button
                type="button"
                onClick={() => changerEtape(0)}
                disabled={etape === 0}
                className={classeBoutonSecondaire}
              >
                <RotateCcw className="size-4" aria-hidden />
                Réinitialiser (Étape 0)
              </button>
            </div>

            <p className="text-sm font-medium" aria-live="polite">
              <span className="font-mono text-xs uppercase tracking-wider text-ink/60">
                Étape {etape} / {totalPieces} :
              </span>{' '}
              <span className="font-semibold text-ink">
                {pieceActive ? pieceActive.nomPiece : 'Arme assemblée'}
              </span>
            </p>
          </div>
        </section>

        {/* Colonne droite : Panneau technique + Nomenclature synchronisée */}
        <aside aria-label="Fiche technique et nomenclature" className="flex flex-col gap-6">
          {/* Carte d'identité de l'arme */}
          <div className="border border-ink bg-paper p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="border border-ink px-2 py-0.5 text-[11px] font-medium uppercase tracking-widest">
                {weapon.categorie}
              </span>
              <span
                className={`px-2 py-0.5 text-[11px] font-semibold uppercase tracking-widest text-paper ${
                  surDevis ? 'bg-ink' : 'bg-accent'
                }`}
              >
                {weapon.statut}
              </span>
            </div>

            <p className="mt-3 font-mono text-xs text-ink/60">Réf. {weapon.reference}</p>
            <h1 className="mt-1 font-serif text-3xl font-bold leading-tight">{weapon.nom}</h1>
            <p className="mt-3 text-sm leading-relaxed text-ink/75">{weapon.description}</p>

            <div className="mt-5 flex items-baseline justify-between border-t border-ink pt-4">
              <span className="text-xs uppercase tracking-widest text-ink/60">Prix de base</span>
              <div className="text-right">
                <p className="text-xl font-semibold">
                  {surDevis ? 'Sur devis' : formaterPrix(weapon.prixBase)}
                </p>
                {surDevis && (
                  <p className="text-[11px] text-ink/60">Base indicative : {formaterPrix(weapon.prixBase)}</p>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={ajouterArmeComplete}
              className="mt-4 flex w-full items-center justify-center gap-2 bg-accent px-4 py-2.5 text-sm font-semibold text-paper transition-colors hover:bg-accent-dark"
            >
              {retour?.cible === 'arme' && retour.type === 'succes' ? (
                <Check className="size-4" aria-hidden />
              ) : (
                <ShoppingCart className="size-4" aria-hidden />
              )}
              Ajouter l&apos;arme complète au panier
            </button>

            <p role="status" className="mt-2 min-h-4 text-xs">
              {retour && (
                <span className={retour.type === 'succes' ? 'font-medium text-accent-dark' : 'text-ink'}>
                  {retour.message}
                </span>
              )}
            </p>
          </div>

          {/* Tableau de nomenclature synchronisée (détails dépliés sur la pièce active uniquement) */}
          <div className="border border-ink bg-paper">
            <div className="border-b border-ink px-4 py-3">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-xl font-semibold">Nomenclature technique</h2>
                <span className="font-mono text-xs text-ink/60">{totalPieces} pièces</span>
              </div>
              <p className="mt-1 text-xs text-ink/60">
                Sélectionnez une pièce (en 3D ou dans la liste) pour afficher ses caractéristiques.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-ink bg-[#FAFAFA] text-[11px] uppercase tracking-wider text-ink/70">
                    <th scope="col" className="px-3 py-2 font-semibold">
                      Pièce
                    </th>
                    <th scope="col" className="px-3 py-2 text-right font-semibold">
                      Prix
                    </th>
                    <th scope="col" className="w-11 px-2 py-2 text-center font-semibold">
                      <span className="sr-only">Ajouter au panier</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink/20">
                  {weapon.pieces.map((piece, index) => {
                    const numeroEtape = index + 1;
                    const estActive = etape === numeroEtape;
                    const ajoutee = retour?.cible === piece.id && retour.type === 'succes';

                    return (
                      <tr
                        key={piece.id}
                        onClick={() => changerEtape(numeroEtape)}
                        aria-selected={estActive}
                        aria-expanded={estActive}
                        className={`cursor-pointer transition-colors ${
                          estActive
                            ? 'border-l-4 border-l-accent bg-accent/10'
                            : 'border-l-4 border-l-transparent hover:bg-[#FAFAFA]'
                        }`}
                      >
                        <td className="px-3 py-2.5 align-top">
                          <div className="flex items-center gap-2">
                            <ChevronDown
                              className={`size-3.5 shrink-0 transition-transform ${
                                estActive ? 'rotate-180 text-accent-dark' : '-rotate-90 text-ink/40'
                              }`}
                              aria-hidden
                            />
                            <span className="font-mono text-[11px] text-ink/50">
                              {String(numeroEtape).padStart(2, '0')}
                            </span>
                            <span className={`font-semibold ${estActive ? 'text-accent-dark' : 'text-ink'}`}>
                              {piece.nomPiece}
                            </span>
                            <span
                              className={`border px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider ${
                                piece.remplacable
                                  ? 'border-accent text-accent-dark'
                                  : 'border-ink/40 text-ink/60'
                              }`}
                            >
                              {piece.remplacable ? 'Remplaçable' : 'Fixe'}
                            </span>
                          </div>

                          {/* Caractéristiques affichées uniquement pour la pièce active */}
                          {estActive && (
                            <div className="mt-2 border-t border-accent/30 pl-5 pt-2">
                              <p className="text-xs leading-relaxed text-ink/85">{piece.roleDescription}</p>
                              <p className="mt-1.5 font-mono text-[11px] text-ink/55">
                                Maillage 3D : {piece.meshName}
                              </p>
                            </div>
                          )}
                        </td>

                        <td className="whitespace-nowrap px-3 py-2.5 text-right align-top font-mono text-xs font-medium">
                          {surDevis ? 'Sur devis' : formaterPrix(piece.prixUnitaire)}
                        </td>

                        <td className="px-2 py-2.5 text-center align-top">
                          <button
                            type="button"
                            onClick={(e) => ajouterPiece(e, piece)}
                            disabled={!piece.remplacable}
                            aria-label={
                              piece.remplacable
                                ? `Ajouter ${piece.nomPiece} au panier`
                                : `${piece.nomPiece} : pièce fixe non vendue séparément`
                            }
                            title={
                              piece.remplacable
                                ? 'Ajouter cette pièce au panier'
                                : 'Pièce fixe, non vendue séparément'
                            }
                            className="inline-flex size-7 items-center justify-center border border-ink bg-paper transition-colors hover:border-accent hover:bg-accent hover:text-paper disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:border-ink disabled:hover:bg-paper disabled:hover:text-ink"
                          >
                            {ajoutee ? <Check className="size-3.5" aria-hidden /> : <Plus className="size-3.5" aria-hidden />}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

export function WeaponDetailPage({ weaponId, onNavigate }: WeaponDetailPageProps) {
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

  return <FicheDetaillee key={weapon.id} weapon={weapon} onRetour={retour} />;
}
