import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Box,
  Eye,
  EyeOff,
  FileBox,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useApp } from '../context/useApp';
import { useToast } from '../context/useToast';
import type { Vector3Tuple, Weapon, WeaponCategory, WeaponPart, WeaponStatus } from '../types/domain';
import type { Navigate } from '../types/navigation';
import { formaterPrix } from '../utils/format';
import { extraireMaillagesGlb, libelleDepuisMeshName } from '../utils/glbInspector';

/* ---------------------------------------------------------------
   Espace Armurier ergonomique :
   - Vue par défaut : Catalogue Armurier + bouton "+ Ajouter une nouvelle arme"
   - Formulaire masqué par défaut, ouvert à la demande (création ou édition)
   - Saisie progressive des pièces via "+ Ajouter une pièce" (blocs réordonnables)
   --------------------------------------------------------------- */

interface ArmorerPageProps {
  onNavigate: Navigate;
}

interface LignePieceForm {
  id: string;
  meshName: string;
  nomPiece: string;
  roleDescription: string;
  remplacable: boolean;
  prixUnitaire: string;
  x: string;
  y: string;
  z: string;
}

interface PrereglageVecteur {
  libelle: string;
  vecteur: Vector3Tuple;
}

const PREREGLAGES_VECTEURS: PrereglageVecteur[] = [
  { libelle: 'Haut', vecteur: [0, 1, 0] },
  { libelle: 'Bas', vecteur: [0, -1, 0] },
  { libelle: 'Avant', vecteur: [1.4, 0, 0] },
  { libelle: 'Arrière', vecteur: [-1.4, 0, 0] },
  { libelle: 'Gauche', vecteur: [0, 0, -0.8] },
  { libelle: 'Droite', vecteur: [0, 0, 0.8] },
];

function creerLignePiece(meshName = '', index = 0): LignePieceForm {
  const prereglage = PREREGLAGES_VECTEURS[index % PREREGLAGES_VECTEURS.length];
  return {
    id: `piece-form-${crypto.randomUUID()}`,
    meshName,
    nomPiece: meshName ? libelleDepuisMeshName(meshName) : '',
    roleDescription: '',
    remplacable: true,
    prixUnitaire: '0',
    x: String(prereglage.vecteur[0]),
    y: String(prereglage.vecteur[1]),
    z: String(prereglage.vecteur[2]),
  };
}

function creerLigneDepuisPiece(piece: WeaponPart): LignePieceForm {
  return {
    id: piece.id,
    meshName: piece.meshName,
    nomPiece: piece.nomPiece,
    roleDescription: piece.roleDescription,
    remplacable: piece.remplacable,
    prixUnitaire: String(piece.prixUnitaire),
    x: String(piece.positionExplode[0]),
    y: String(piece.positionExplode[1]),
    z: String(piece.positionExplode[2]),
  };
}

function parserNombre(valeur: string, defaut = 0): number {
  const n = Number.parseFloat(valeur.replace(',', '.'));
  return Number.isFinite(n) ? n : defaut;
}

export function ArmorerPage({ onNavigate }: ArmorerPageProps) {
  const { weapons, ajouterArme, modifierArme, supprimerArme, televerserModele } = useApp();
  const { toastSuccess, toastWarning, toastError } = useToast();

  /* ---------------- Visibilité du formulaire ---------------- */
  const [formulaireOuvert, setFormulaireOuvert] = useState(false);
  const [armeEnEditionId, setArmeEnEditionId] = useState<string | null>(null);

  /* ---------------- Champs généraux de l'arme ---------------- */
  const [nom, setNom] = useState('');
  const [reference, setReference] = useState('');
  const [categorie, setCategorie] = useState<WeaponCategory>('Civil');
  const [statut, setStatut] = useState<WeaponStatus>('Disponible');
  const [prixBase, setPrixBase] = useState('');
  const [description, setDescription] = useState('');
  const [visibleCatalogue, setVisibleCatalogue] = useState(true);

  /* ---------------- Fichier 3D (.glb) ---------------- */
  const [nomFichierGlb, setNomFichierGlb] = useState<string | null>(null);
  const [fichierGlbEnAttente, setFichierGlbEnAttente] = useState<File | null>(null);
  const [modelUrl, setModelUrl] = useState<string | undefined>(undefined);
  const [maillagesDetectes, setMaillagesDetectes] = useState<string[]>([]);
  const [analyseEnCours, setAnalyseEnCours] = useState(false);
  const [enregistrementEnCours, setEnregistrementEnCours] = useState(false);

  /* ---------------- Pièces ajoutées progressivement ---------------- */
  const [lignesPieces, setLignesPieces] = useState<LignePieceForm[]>([]);
  const [idConfirmationSuppression, setIdConfirmationSuppression] = useState<string | null>(null);

  const inputFichierRef = useRef<HTMLInputElement>(null);
  const formulaireRef = useRef<HTMLElement>(null);

  const viderChampsFormulaire = () => {
    setArmeEnEditionId(null);
    setNom('');
    setReference('');
    setCategorie('Civil');
    setStatut('Disponible');
    setPrixBase('');
    setDescription('');
    setVisibleCatalogue(true);
    setModelUrl(undefined);
    setNomFichierGlb(null);
    setFichierGlbEnAttente(null);
    setMaillagesDetectes([]);
    setLignesPieces([]);
    if (inputFichierRef.current) inputFichierRef.current.value = '';
  };

  const ouvrirNouvelleArme = () => {
    viderChampsFormulaire();
    setLignesPieces([creerLignePiece('canon', 0)]);
    setFormulaireOuvert(true);
    window.setTimeout(() => {
      formulaireRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
  };

  const fermerFormulaire = () => {
    setFormulaireOuvert(false);
    viderChampsFormulaire();
  };

  const chargerPourEdition = (weapon: Weapon) => {
    setArmeEnEditionId(weapon.id);
    setNom(weapon.nom);
    setReference(weapon.reference);
    setCategorie(weapon.categorie);
    setStatut(weapon.statut);
    setPrixBase(String(weapon.prixBase));
    setDescription(weapon.description);
    setVisibleCatalogue(weapon.visible !== false);
    setModelUrl(weapon.modelUrl);
    setNomFichierGlb(weapon.modelUrl ? 'Modèle .glb existant' : null);
    setFichierGlbEnAttente(null);
    setMaillagesDetectes(weapon.pieces.map((p) => p.meshName));
    setLignesPieces(weapon.pieces.map(creerLigneDepuisPiece));
    setFormulaireOuvert(true);
    if (inputFichierRef.current) inputFichierRef.current.value = '';
    window.setTimeout(() => {
      formulaireRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
  };

  /* ---------------- Import & analyse locale du .glb ---------------- */
  const auChangementFichier = async (evenement: ChangeEvent<HTMLInputElement>) => {
    const fichier = evenement.target.files?.[0];
    if (!fichier) return;

    if (!fichier.name.toLowerCase().endsWith('.glb')) {
      toastError('Seuls les fichiers 3D au format .glb sont acceptés.', 'Format invalide');
      evenement.target.value = '';
      return;
    }

    const urlLocale = URL.createObjectURL(fichier);
    setAnalyseEnCours(true);

    try {
      const maillages = await extraireMaillagesGlb(urlLocale);
      URL.revokeObjectURL(urlLocale);
      setFichierGlbEnAttente(fichier);
      setNomFichierGlb(fichier.name);
      setMaillagesDetectes(maillages);

      if (maillages.length > 0) {
        setLignesPieces(maillages.map((meshName, index) => creerLignePiece(meshName, index)));
        toastSuccess(
          `${maillages.length} maillage(s) détecté(s) dans « ${fichier.name} ».`,
          'Fichier .glb analysé',
        );
      } else {
        toastWarning(
          'Aucun maillage nommé détecté. Ajoutez vos pièces manuellement ci-dessous.',
          'Fichier .glb chargé',
        );
      }
    } catch (erreur) {
      URL.revokeObjectURL(urlLocale);
      setFichierGlbEnAttente(null);
      setNomFichierGlb(null);
      toastError(
        erreur instanceof Error ? erreur.message : 'Le fichier .glb semble corrompu ou illisible.',
        'Lecture .glb impossible',
      );
    } finally {
      setAnalyseEnCours(false);
    }
  };

  const retirerFichierGlb = () => {
    setModelUrl(undefined);
    setNomFichierGlb(null);
    setFichierGlbEnAttente(null);
    setMaillagesDetectes([]);
    if (inputFichierRef.current) inputFichierRef.current.value = '';
  };

  /* ---------------- Gestion progressive des blocs Pièces ---------------- */
  const ajouterBlocPiece = () => {
    const dejaUtilises = new Set(lignesPieces.map((l) => l.meshName));
    const prochainMesh = maillagesDetectes.find((m) => !dejaUtilises.has(m)) ?? '';
    setLignesPieces((prev) => [...prev, creerLignePiece(prochainMesh, prev.length)]);
  };

  const mettreAJourLigne = <K extends keyof LignePieceForm>(
    id: string,
    champ: K,
    valeur: LignePieceForm[K],
  ) => {
    setLignesPieces((prev) => prev.map((l) => (l.id === id ? { ...l, [champ]: valeur } : l)));
  };

  const appliquerPrereglage = (id: string, vecteur: Vector3Tuple) => {
    setLignesPieces((prev) =>
      prev.map((l) =>
        l.id === id
          ? { ...l, x: String(vecteur[0]), y: String(vecteur[1]), z: String(vecteur[2]) }
          : l,
      ),
    );
  };

  const deplacerLigne = (index: number, direction: -1 | 1) => {
    const cible = index + direction;
    if (cible < 0 || cible >= lignesPieces.length) return;
    setLignesPieces((prev) => {
      const copie = [...prev];
      const [element] = copie.splice(index, 1);
      copie.splice(cible, 0, element);
      return copie;
    });
  };

  const retirerLigne = (id: string) => {
    setLignesPieces((prev) => prev.filter((l) => l.id !== id));
  };

  /* ---------------- Enregistrement Supabase ---------------- */
  const soumettreArme = async (evenement: FormEvent<HTMLFormElement>) => {
    evenement.preventDefault();

    const nomPropre = nom.trim();
    const refPropre = reference.trim().toUpperCase();
    const descPropre = description.trim();
    const prixNumerique = Math.max(0, Math.round(parserNombre(prixBase, 0)));

    if (!nomPropre || !refPropre || !descPropre) {
      toastError('Renseignez le nom, la référence et la description de l’arme.', 'Champs requis');
      return;
    }

    if (lignesPieces.length === 0) {
      toastError('Ajoutez au moins une pièce avec le bouton « + Ajouter une pièce ».', 'Nomenclature vide');
      return;
    }

    const nomsMeshVus = new Set<string>();
    const piecesValidees: WeaponPart[] = [];

    for (const ligne of lignesPieces) {
      const meshPropre = ligne.meshName.trim();
      const pieceNomPropre = ligne.nomPiece.trim();
      if (!meshPropre || !pieceNomPropre) {
        toastError('Chaque pièce doit comporter un nom commercial et un meshName.', 'Pièce incomplète');
        return;
      }
      if (nomsMeshVus.has(meshPropre)) {
        toastError(`Le meshName « ${meshPropre} » est en doublon.`, 'Doublon détecté');
        return;
      }
      nomsMeshVus.add(meshPropre);

      piecesValidees.push({
        id: `${refPropre.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${meshPropre}-${crypto.randomUUID().slice(0, 6)}`,
        meshName: meshPropre,
        nomPiece: pieceNomPropre,
        roleDescription: ligne.roleDescription.trim() || 'Composant technique de l’arme.',
        remplacable: ligne.remplacable,
        prixUnitaire: Math.max(0, Math.round(parserNombre(ligne.prixUnitaire, 0))),
        positionExplode: [
          parserNombre(ligne.x, 0),
          parserNombre(ligne.y, 0),
          parserNombre(ligne.z, 0),
        ],
      });
    }

    setEnregistrementEnCours(true);
    try {
      let urlFinale = modelUrl;
      if (fichierGlbEnAttente) {
        const upload = await televerserModele(fichierGlbEnAttente, refPropre);
        if (!upload.ok) {
          toastError(upload.erreur, 'Échec upload .glb');
          return;
        }
        urlFinale = upload.url;
      }

      const donneesArme = {
        reference: refPropre,
        nom: nomPropre,
        categorie,
        statut,
        prixBase: prixNumerique,
        description: descPropre,
        modelUrl: urlFinale,
        visible: visibleCatalogue,
        pieces: piecesValidees,
      };

      const resultat = armeEnEditionId
        ? await modifierArme(armeEnEditionId, donneesArme)
        : await ajouterArme(donneesArme);

      if (!resultat.ok) {
        toastError(resultat.erreur, 'Enregistrement refusé');
        return;
      }

      toastSuccess(
        armeEnEditionId
          ? `Modifications enregistrées pour « ${nomPropre} » (${refPropre}).`
          : `Arme « ${nomPropre} » (${refPropre}) ajoutée au catalogue.`,
        armeEnEditionId ? 'Arme modifiée' : 'Arme ajoutée',
      );

      fermerFormulaire();
    } finally {
      setEnregistrementEnCours(false);
    }
  };

  /* ---------------- Actions sur la liste existante ---------------- */
  const basculerStatutArme = async (weaponId: string, statutActuel: WeaponStatus) => {
    const nouveauStatut: WeaponStatus = statutActuel === 'Disponible' ? 'Sur devis' : 'Disponible';
    const resultat = await modifierArme(weaponId, { statut: nouveauStatut });
    if (!resultat.ok) {
      toastError(resultat.erreur, 'Modification refusée');
      return;
    }
    if (nouveauStatut === 'Sur devis') {
      toastWarning('Statut basculé sur « Sur devis ».', 'Statut mis à jour');
    } else {
      toastSuccess('Statut basculé sur « Disponible ».', 'Statut mis à jour');
    }
  };

  const basculerVisibiliteArme = async (weapon: Weapon) => {
    const nouvelleVisibilite = weapon.visible === false;
    const resultat = await modifierArme(weapon.id, { visible: nouvelleVisibilite });
    if (!resultat.ok) {
      toastError(resultat.erreur, 'Modification refusée');
      return;
    }
    if (nouvelleVisibilite) {
      toastSuccess(
        `« ${weapon.nom} » est de nouveau visible dans le catalogue.`,
        'Arme publiée',
      );
    } else {
      toastWarning(
        `« ${weapon.nom} » est masquée du catalogue (maintenance / rupture).`,
        'Arme masquée',
      );
    }
  };

  const confirmerSuppression = async (weaponId: string) => {
    if (armeEnEditionId === weaponId) fermerFormulaire();
    const resultat = await supprimerArme(weaponId);
    if (!resultat.ok) {
      toastError(resultat.erreur, 'Suppression refusée');
    } else {
      toastSuccess('Arme supprimée du catalogue.', 'Suppression effectuée');
    }
    setIdConfirmationSuppression(null);
  };

  const classeChamp =
    'mt-1.5 w-full rounded-lg border border-border-subtle bg-paper px-3 py-2 text-sm text-ink outline-none transition-colors placeholder:text-ink/35 focus:border-accent dark:border-[#27272A] dark:bg-[#09090B]';

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
      <button
        type="button"
        onClick={() => onNavigate({ page: 'catalogue' })}
        className="mb-5 inline-flex min-h-10 items-center gap-2 rounded-lg border border-border-subtle bg-paper px-3.5 py-2 text-xs font-medium text-ink transition-colors hover:border-accent hover:text-accent dark:border-[#27272A]"
      >
        <ArrowLeft className="size-3.5" aria-hidden />
        Retour au catalogue
      </button>

      {/* En-tête Catalogue Armurier + bouton principal "+ Ajouter une nouvelle arme" */}
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-border-subtle pb-6 dark:border-[#27272A]">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-accent">
            Administration · Espace Armurier
          </p>
          <h1 className="mt-1.5 font-serif text-3xl font-bold tracking-tight sm:text-4xl">
            Catalogue Armurier
          </h1>
          <p className="mt-1 text-sm text-ink/65">
            {weapons.length} arme{weapons.length > 1 ? 's' : ''} référencée
            {weapons.length > 1 ? 's' : ''} en base PostgreSQL.
          </p>
        </div>

        {!formulaireOuvert ? (
          <button
            type="button"
            onClick={ouvrirNouvelleArme}
            className="inline-flex items-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-dark"
          >
            <Plus className="size-4" aria-hidden />
            Ajouter une nouvelle arme
          </button>
        ) : (
          <button
            type="button"
            onClick={fermerFormulaire}
            className="inline-flex items-center gap-2 rounded-lg border border-border-subtle bg-paper px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:border-ink dark:border-[#27272A]"
          >
            <X className="size-4" aria-hidden />
            Annuler / Fermer
          </button>
        )}
      </header>

      {/* ---------------- Formulaire masqué par défaut (Création / Édition) ---------------- */}
      {formulaireOuvert && (
        <section
          ref={formulaireRef}
          aria-label="Formulaire d'arme"
          className="mt-8 scroll-mt-24 rounded-2xl border border-border-subtle bg-paper p-6 shadow-xs dark:border-[#27272A] dark:bg-[#141416]"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle pb-4 dark:border-[#27272A]">
            <div>
              <h2 className="font-serif text-2xl font-bold text-ink">
                {armeEnEditionId ? 'Modifier une arme existante' : 'Nouvelle arme'}
              </h2>
              <p className="mt-0.5 text-xs text-ink/60">
                Renseignez les informations générales, importez un modèle .glb (optionnel) et ajoutez
                vos pièces au fur et à mesure.
              </p>
            </div>
            <button
              type="button"
              onClick={fermerFormulaire}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle px-3 py-1.5 text-xs font-medium text-ink/75 transition-colors hover:border-ink hover:text-ink dark:border-[#27272A]"
            >
              <X className="size-3.5" aria-hidden />
              Annuler / Fermer
            </button>
          </div>

          <form onSubmit={(e) => void soumettreArme(e)} className="mt-6 space-y-8">
            {/* Champs généraux */}
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              <label className="block text-xs font-semibold uppercase tracking-wider text-ink/70">
                Nom de l&apos;arme *
                <input
                  type="text"
                  required
                  value={nom}
                  onChange={(e) => setNom(e.target.value)}
                  placeholder="Ex. Fusil de précision M24"
                  className={classeChamp}
                />
              </label>

              <label className="block text-xs font-semibold uppercase tracking-wider text-ink/70">
                Référence *
                <input
                  type="text"
                  required
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                  placeholder="Ex. ARM-2026-04"
                  className={`${classeChamp} font-mono uppercase`}
                />
              </label>

              <label className="block text-xs font-semibold uppercase tracking-wider text-ink/70">
                Prix de base (FCFA) *
                <input
                  type="number"
                  min={0}
                  step={1}
                  required
                  value={prixBase}
                  onChange={(e) => setPrixBase(e.target.value)}
                  placeholder="Ex. 1500000"
                  className={`${classeChamp} font-mono`}
                />
              </label>

              <label className="block text-xs font-semibold uppercase tracking-wider text-ink/70">
                Catégorie *
                <select
                  value={categorie}
                  onChange={(e) => setCategorie(e.target.value as WeaponCategory)}
                  className={classeChamp}
                >
                  <option value="Civil">Civil</option>
                  <option value="Militaire">Militaire</option>
                </select>
              </label>

              <label className="block text-xs font-semibold uppercase tracking-wider text-ink/70">
                Statut commercial *
                <select
                  value={statut}
                  onChange={(e) => setStatut(e.target.value as WeaponStatus)}
                  className={classeChamp}
                >
                  <option value="Disponible">Disponible</option>
                  <option value="Sur devis">Sur devis</option>
                </select>
              </label>

              {/* Import fichier .glb optionnel */}
              <div className="block text-xs font-semibold uppercase tracking-wider text-ink/70">
                Modèle 3D (.glb, optionnel)
                <div className="mt-1.5 flex items-center gap-2">
                  <label className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-border-subtle bg-surface px-3 py-2 text-xs font-medium normal-case tracking-normal text-ink transition-colors hover:border-accent hover:text-accent dark:border-[#27272A] dark:bg-[#09090B]">
                    <Upload className="size-3.5 text-accent" aria-hidden />
                    <span className="truncate">
                      {analyseEnCours
                        ? 'Analyse en cours…'
                        : nomFichierGlb ?? 'Importer un fichier .glb'}
                    </span>
                    <input
                      ref={inputFichierRef}
                      type="file"
                      accept=".glb"
                      onChange={(e) => void auChangementFichier(e)}
                      className="sr-only"
                    />
                  </label>
                  {nomFichierGlb && (
                    <button
                      type="button"
                      onClick={retirerFichierGlb}
                      title="Retirer le fichier .glb"
                      aria-label="Retirer le fichier .glb"
                      className="flex size-9 items-center justify-center rounded-lg border border-border-subtle text-ink/60 transition-colors hover:border-red-600 hover:text-red-600 dark:border-[#27272A]"
                    >
                      <X className="size-4" aria-hidden />
                    </button>
                  )}
                </div>
              </div>
            </div>

            <label className="block text-xs font-semibold uppercase tracking-wider text-ink/70">
              Description technique *
              <textarea
                required
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Calibre, principe mécanique, usage et particularités…"
                className={classeChamp}
              />
            </label>

            <label className="inline-flex cursor-pointer items-center gap-2.5 text-xs font-medium text-ink">
              <input
                type="checkbox"
                checked={visibleCatalogue}
                onChange={(e) => setVisibleCatalogue(e.target.checked)}
                className="size-4 accent-accent"
              />
              Afficher cette arme dans le catalogue public (décocher si maintenance ou rupture)
            </label>

            {/* Datalist des meshName extraits du .glb */}
            {maillagesDetectes.length > 0 && (
              <datalist id="liste-mesh-detectes">
                {maillagesDetectes.map((m) => (
                  <option key={m} value={m} />
                ))}
              </datalist>
            )}

            {/* Pièces détachées — ajout progressif par blocs */}
            <div className="border-t border-border-subtle pt-6 dark:border-[#27272A]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-serif text-xl font-bold text-ink">
                    Nomenclature des pièces ({lignesPieces.length})
                  </h3>
                  <p className="text-xs text-ink/60">
                    Ajoutez les pièces une par une dans l&apos;ordre de démontage (étape 1 → N).
                  </p>
                </div>
              </div>

              <div className="mt-4 space-y-4">
                {lignesPieces.map((ligne, index) => (
                  <div
                    key={ligne.id}
                    className="rounded-xl border border-border-subtle bg-surface p-4 dark:border-[#27272A] dark:bg-[#09090B]/60"
                  >
                    {/* En-tête du bloc pièce */}
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-2.5 dark:border-[#27272A]">
                      <span className="font-mono text-xs font-bold uppercase tracking-wider text-accent">
                        Pièce #{String(index + 1).padStart(2, '0')}
                      </span>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={index === 0}
                          onClick={() => deplacerLigne(index, -1)}
                          title="Monter cette pièce"
                          aria-label="Monter cette pièce"
                          className="rounded-md border border-border-subtle p-1 text-ink/60 transition-colors hover:border-accent hover:text-accent disabled:opacity-30 dark:border-[#27272A]"
                        >
                          <ArrowUp className="size-3.5" aria-hidden />
                        </button>
                        <button
                          type="button"
                          disabled={index === lignesPieces.length - 1}
                          onClick={() => deplacerLigne(index, 1)}
                          title="Descendre cette pièce"
                          aria-label="Descendre cette pièce"
                          className="rounded-md border border-border-subtle p-1 text-ink/60 transition-colors hover:border-accent hover:text-accent disabled:opacity-30 dark:border-[#27272A]"
                        >
                          <ArrowDown className="size-3.5" aria-hidden />
                        </button>
                        <button
                          type="button"
                          onClick={() => retirerLigne(ligne.id)}
                          title="Retirer cette pièce"
                          aria-label="Retirer cette pièce"
                          className="ml-1 rounded-md border border-border-subtle p-1 text-ink/60 transition-colors hover:border-red-600 hover:text-red-600 dark:border-[#27272A]"
                        >
                          <Trash2 className="size-3.5" aria-hidden />
                        </button>
                      </div>
                    </div>

                    {/* Champs de la pièce */}
                    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-ink/65">
                        Nom de la pièce *
                        <input
                          type="text"
                          required
                          value={ligne.nomPiece}
                          onChange={(e) => mettreAJourLigne(ligne.id, 'nomPiece', e.target.value)}
                          placeholder="Ex. Canon rayé 24&quot;"
                          className={classeChamp}
                        />
                      </label>

                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-ink/65">
                        meshName (.glb) *
                        <input
                          type="text"
                          required
                          list={maillagesDetectes.length > 0 ? 'liste-mesh-detectes' : undefined}
                          value={ligne.meshName}
                          onChange={(e) => mettreAJourLigne(ligne.id, 'meshName', e.target.value)}
                          placeholder="Ex. canon"
                          className={`${classeChamp} font-mono`}
                        />
                      </label>

                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-ink/65">
                        Prix unitaire (FCFA)
                        <input
                          type="number"
                          min={0}
                          step={1}
                          value={ligne.prixUnitaire}
                          onChange={(e) =>
                            mettreAJourLigne(ligne.id, 'prixUnitaire', e.target.value)
                          }
                          className={`${classeChamp} font-mono`}
                        />
                      </label>

                      <div className="flex items-end pb-2">
                        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-ink">
                          <input
                            type="checkbox"
                            checked={ligne.remplacable}
                            onChange={(e) =>
                              mettreAJourLigne(ligne.id, 'remplacable', e.target.checked)
                            }
                            className="size-4 accent-accent"
                          />
                          Pièce remplaçable (vendue séparément)
                        </label>
                      </div>
                    </div>

                    <div className="mt-4 grid gap-4 lg:grid-cols-[1.4fr_1fr]">
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-ink/65">
                        Rôle technique
                        <input
                          type="text"
                          value={ligne.roleDescription}
                          onChange={(e) =>
                            mettreAJourLigne(ligne.id, 'roleDescription', e.target.value)
                          }
                          placeholder="Ex. Guide le projectile et assure la stabilité balistique."
                          className={classeChamp}
                        />
                      </label>

                      <div>
                        <span className="block text-[11px] font-semibold uppercase tracking-wider text-ink/65">
                          Axe d&apos;éclatement (X / Y / Z)
                        </span>
                        <div className="mt-1.5 flex flex-wrap items-center gap-2">
                          <div className="grid w-44 grid-cols-3 gap-1.5">
                            <input
                              type="number"
                              step="0.1"
                              value={ligne.x}
                              onChange={(e) => mettreAJourLigne(ligne.id, 'x', e.target.value)}
                              aria-label="Axe X"
                              className="rounded-md border border-border-subtle bg-paper px-2 py-1.5 font-mono text-xs dark:border-[#27272A] dark:bg-[#09090B]"
                            />
                            <input
                              type="number"
                              step="0.1"
                              value={ligne.y}
                              onChange={(e) => mettreAJourLigne(ligne.id, 'y', e.target.value)}
                              aria-label="Axe Y"
                              className="rounded-md border border-border-subtle bg-paper px-2 py-1.5 font-mono text-xs dark:border-[#27272A] dark:bg-[#09090B]"
                            />
                            <input
                              type="number"
                              step="0.1"
                              value={ligne.z}
                              onChange={(e) => mettreAJourLigne(ligne.id, 'z', e.target.value)}
                              aria-label="Axe Z"
                              className="rounded-md border border-border-subtle bg-paper px-2 py-1.5 font-mono text-xs dark:border-[#27272A] dark:bg-[#09090B]"
                            />
                          </div>

                          <div className="flex flex-wrap gap-1">
                            {PREREGLAGES_VECTEURS.map((p) => (
                              <button
                                key={p.libelle}
                                type="button"
                                onClick={() => appliquerPrereglage(ligne.id, p.vecteur)}
                                className="rounded-md border border-border-subtle bg-paper px-2 py-1 text-[10px] font-medium text-ink/75 transition-colors hover:border-accent hover:bg-accent hover:text-white dark:border-[#27272A] dark:bg-[#09090B]"
                              >
                                {p.libelle}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}

                {/* Bouton "+ Ajouter une pièce" juste en dessous */}
                <button
                  type="button"
                  onClick={ajouterBlocPiece}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-accent/60 bg-accent/5 py-3 text-xs font-semibold text-accent transition-colors hover:border-accent hover:bg-accent/10"
                >
                  <Plus className="size-4" aria-hidden />
                  Ajouter une pièce
                </button>
              </div>
            </div>

            {/* Barre de soumission */}
            <div className="flex flex-wrap items-center justify-end gap-3 border-t border-border-subtle pt-5 dark:border-[#27272A]">
              <button
                type="button"
                onClick={fermerFormulaire}
                className="rounded-lg border border-border-subtle px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:border-ink dark:border-[#27272A]"
              >
                Annuler / Fermer
              </button>
              <button
                type="submit"
                disabled={analyseEnCours || enregistrementEnCours}
                className="inline-flex items-center gap-2 rounded-lg bg-accent px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-dark disabled:opacity-50"
              >
                {enregistrementEnCours
                  ? 'Enregistrement…'
                  : armeEnEditionId
                    ? 'Enregistrer les modifications'
                    : "Publier l'arme dans le catalogue"}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* ---------------- Liste des armes existantes (affichée par défaut) ---------------- */}
      <section aria-label="Liste des armes du catalogue" className="mt-8">
        <div className="overflow-hidden rounded-2xl border border-border-subtle bg-paper dark:border-[#27272A] dark:bg-[#141416]">
          {/* Cartes empilées lisibles sur mobile (< md) */}
          <div className="divide-y divide-border-subtle/70 md:hidden dark:divide-[#27272A]/70">
            {weapons.map((weapon) => (
              <div key={weapon.id} className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-ink">{weapon.nom}</p>
                    <p className="font-mono text-xs text-ink/55">
                      {weapon.reference} · {weapon.pieces.length} pièce
                      {weapon.pieces.length > 1 ? 's' : ''}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      weapon.statut === 'Sur devis'
                        ? 'bg-amber-500/15 text-amber-700 dark:text-amber-400'
                        : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                    }`}
                  >
                    {weapon.statut}
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="rounded-md border border-border-subtle bg-surface px-2 py-0.5 text-[11px] font-medium text-ink/80 dark:border-[#27272A] dark:bg-[#09090B]">
                      {weapon.categorie}
                    </span>
                    <span className="text-ink/60">
                      {weapon.modelUrl ? '.glb actif' : 'Géométrie 3D'}
                    </span>
                  </div>
                  <span className="font-mono font-semibold text-ink">
                    {weapon.statut === 'Sur devis' ? 'Sur devis' : formaterPrix(weapon.prixBase)}
                  </span>
                </div>

                {idConfirmationSuppression === weapon.id ? (
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => void confirmerSuppression(weapon.id)}
                      className="min-h-10 flex-1 rounded-lg bg-red-600 px-3 text-xs font-semibold text-white hover:bg-red-700"
                    >
                      Confirmer suppression
                    </button>
                    <button
                      type="button"
                      onClick={() => setIdConfirmationSuppression(null)}
                      className="min-h-10 rounded-lg border border-border-subtle px-3 text-xs font-medium text-ink dark:border-[#27272A]"
                    >
                      Annuler
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => chargerPourEdition(weapon)}
                      className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-lg border border-border-subtle px-3 text-xs font-medium text-ink hover:border-accent hover:text-accent dark:border-[#27272A]"
                    >
                      <Pencil className="size-3.5" aria-hidden />
                      Modifier
                    </button>
                    <button
                      type="button"
                      onClick={() => void basculerStatutArme(weapon.id, weapon.statut)}
                      className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-lg border border-border-subtle px-3 text-xs font-medium text-ink hover:border-accent hover:text-accent dark:border-[#27272A]"
                    >
                      <RefreshCw className="size-3.5" aria-hidden />
                      Statut
                    </button>
                    <button
                      type="button"
                      onClick={() => setIdConfirmationSuppression(weapon.id)}
                      aria-label={`Supprimer ${weapon.nom}`}
                      className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-border-subtle text-ink/55 hover:border-red-600 hover:text-red-600 dark:border-[#27272A]"
                    >
                      <Trash2 className="size-4" aria-hidden />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Tableau complet sur Desktop (>= md) */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-border-subtle bg-surface text-left text-[11px] uppercase tracking-wider text-ink/55 dark:border-[#27272A] dark:bg-[#09090B]">
                  <th className="px-5 py-3.5">Arme</th>
                  <th className="px-3 py-3.5">Catégorie</th>
                  <th className="px-3 py-3.5">Statut</th>
                  <th className="px-3 py-3.5">Catalogue</th>
                  <th className="px-3 py-3.5">Modèle 3D</th>
                  <th className="px-3 py-3.5 text-right">Prix de base</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle/70 dark:divide-[#27272A]/70">
                {weapons.map((weapon) => (
                  <tr key={weapon.id} className="align-middle">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-ink">{weapon.nom}</p>
                      <p className="font-mono text-xs text-ink/55">
                        {weapon.reference} · {weapon.pieces.length} pièce
                        {weapon.pieces.length > 1 ? 's' : ''}
                      </p>
                    </td>

                    <td className="px-3 py-4">
                      <span className="rounded-md border border-border-subtle bg-surface px-2.5 py-0.5 text-xs font-medium text-ink/80 dark:border-[#27272A] dark:bg-[#09090B]">
                        {weapon.categorie}
                      </span>
                    </td>

                    <td className="px-3 py-4">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          weapon.statut === 'Sur devis'
                            ? 'bg-amber-500/15 text-amber-700 dark:text-amber-400'
                            : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                        }`}
                      >
                        {weapon.statut}
                      </span>
                    </td>

                    <td className="px-3 py-4">
                      {weapon.visible !== false ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                          <Eye className="size-3" aria-hidden />
                          Visible
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-ink/10 px-2.5 py-0.5 text-xs font-semibold text-ink/65">
                          <EyeOff className="size-3" aria-hidden />
                          Masquée
                        </span>
                      )}
                    </td>

                    <td className="px-3 py-4 text-xs">
                      {weapon.modelUrl ? (
                        <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700 dark:text-emerald-400">
                          <FileBox className="size-3.5" aria-hidden />
                          .glb actif
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-ink/50">
                          <Box className="size-3.5" aria-hidden />
                          Géométrie 3D
                        </span>
                      )}
                    </td>

                    <td className="px-3 py-4 text-right font-mono text-xs font-semibold text-ink">
                      {weapon.statut === 'Sur devis' ? 'Sur devis' : formaterPrix(weapon.prixBase)}
                    </td>

                    <td className="px-5 py-4 text-right">
                      {idConfirmationSuppression === weapon.id ? (
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => void confirmerSuppression(weapon.id)}
                            className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
                          >
                            Confirmer
                          </button>
                          <button
                            type="button"
                            onClick={() => setIdConfirmationSuppression(null)}
                            className="rounded-lg border border-border-subtle px-2.5 py-1.5 text-xs font-medium text-ink dark:border-[#27272A]"
                          >
                            Annuler
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => chargerPourEdition(weapon)}
                            title="Modifier la fiche"
                            className="inline-flex items-center gap-1 rounded-lg border border-border-subtle px-2.5 py-1.5 text-xs font-medium text-ink transition-colors hover:border-accent hover:text-accent dark:border-[#27272A]"
                          >
                            <Pencil className="size-3.5" aria-hidden />
                            Modifier
                          </button>
                          <button
                            type="button"
                            onClick={() => void basculerVisibiliteArme(weapon)}
                            title={
                              weapon.visible !== false
                                ? 'Masquer du catalogue (maintenance / rupture)'
                                : 'Réafficher dans le catalogue'
                            }
                            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                              weapon.visible !== false
                                ? 'border-border-subtle text-ink hover:border-amber-500 hover:text-amber-600 dark:border-[#27272A]'
                                : 'border-accent/50 bg-accent/10 text-accent hover:bg-accent hover:text-white'
                            }`}
                          >
                            {weapon.visible !== false ? (
                              <>
                                <EyeOff className="size-3.5" aria-hidden />
                                Masquer
                              </>
                            ) : (
                              <>
                                <Eye className="size-3.5" aria-hidden />
                                Afficher
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => void basculerStatutArme(weapon.id, weapon.statut)}
                            title="Basculer Disponible / Sur devis"
                            className="inline-flex items-center gap-1 rounded-lg border border-border-subtle px-2.5 py-1.5 text-xs font-medium text-ink transition-colors hover:border-accent hover:text-accent dark:border-[#27272A]"
                          >
                            <RefreshCw className="size-3.5" aria-hidden />
                            Statut
                          </button>
                          <button
                            type="button"
                            onClick={() => setIdConfirmationSuppression(weapon.id)}
                            title="Supprimer l'arme"
                            aria-label={`Supprimer ${weapon.nom}`}
                            className="rounded-lg border border-border-subtle p-1.5 text-ink/55 transition-colors hover:border-red-600 hover:text-red-600 dark:border-[#27272A]"
                          >
                            <Trash2 className="size-3.5" aria-hidden />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
