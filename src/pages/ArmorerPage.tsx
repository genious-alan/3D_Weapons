import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Box,
  CheckCircle2,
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
   Module d'administration Armurier :
   Import de fichiers .glb, extraction des meshName, mapping de la
   nomenclature et gestion du catalogue existant.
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

  /* ---------------- État du formulaire ---------------- */
  const [armeEnEditionId, setArmeEnEditionId] = useState<string | null>(null);
  const [nom, setNom] = useState('');
  const [reference, setReference] = useState('');
  const [categorie, setCategorie] = useState<WeaponCategory>('Civil');
  const [statut, setStatut] = useState<WeaponStatus>('Disponible');
  const [prixBase, setPrixBase] = useState('');
  const [description, setDescription] = useState('');

  const [nomFichierGlb, setNomFichierGlb] = useState<string | null>(null);
  const [fichierGlbEnAttente, setFichierGlbEnAttente] = useState<File | null>(null);
  const [modelUrl, setModelUrl] = useState<string | undefined>(undefined);
  const [analyseEnCours, setAnalyseEnCours] = useState(false);
  const [enregistrementEnCours, setEnregistrementEnCours] = useState(false);
  const [erreurGlb, setErreurGlb] = useState<string | null>(null);

  const [lignesPieces, setLignesPieces] = useState<LignePieceForm[]>([creerLignePiece('canon', 2)]);
  const [erreurFormulaire, setErreurFormulaire] = useState<string | null>(null);
  const [succesFormulaire, setSuccesFormulaire] = useState<string | null>(null);

  const [idConfirmationSuppression, setIdConfirmationSuppression] = useState<string | null>(null);
  const inputFichierRef = useRef<HTMLInputElement>(null);
  const formulaireRef = useRef<HTMLFormElement>(null);

  const reinitialiserFormulaire = () => {
    setArmeEnEditionId(null);
    setNom('');
    setReference('');
    setCategorie('Civil');
    setStatut('Disponible');
    setPrixBase('');
    setDescription('');
    setModelUrl(undefined);
    setNomFichierGlb(null);
    setFichierGlbEnAttente(null);
    setErreurGlb(null);
    setErreurFormulaire(null);
    setLignesPieces([creerLignePiece('canon', 2)]);
    if (inputFichierRef.current) inputFichierRef.current.value = '';
  };

  /** Charge une arme existante dans le formulaire pour modification complète. */
  const chargerPourEdition = (weapon: Weapon) => {
    setArmeEnEditionId(weapon.id);
    setNom(weapon.nom);
    setReference(weapon.reference);
    setCategorie(weapon.categorie);
    setStatut(weapon.statut);
    setPrixBase(String(weapon.prixBase));
    setDescription(weapon.description);
    setModelUrl(weapon.modelUrl);
    setNomFichierGlb(weapon.modelUrl ? 'Modèle .glb existant' : null);
    setFichierGlbEnAttente(null);
    setErreurGlb(null);
    setErreurFormulaire(null);
    setSuccesFormulaire(null);
    setLignesPieces(
      weapon.pieces.length > 0
        ? weapon.pieces.map(creerLigneDepuisPiece)
        : [creerLignePiece('canon', 2)],
    );
    if (inputFichierRef.current) inputFichierRef.current.value = '';
    formulaireRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  /* ---------------- Import & extraction .glb ---------------- */
  const auChangementFichier = async (evenement: ChangeEvent<HTMLInputElement>) => {
    const fichier = evenement.target.files?.[0];
    if (!fichier) return;

    setErreurGlb(null);
    setErreurFormulaire(null);

    if (!fichier.name.toLowerCase().endsWith('.glb')) {
      setErreurGlb('Format non pris en charge : seuls les fichiers binaires .glb sont acceptés.');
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

      if (maillages.length > 0) {
        setLignesPieces(maillages.map((meshName, index) => creerLignePiece(meshName, index)));
      } else {
        setErreurGlb(
          'Modèle .glb chargé, mais aucun maillage nommé n’a été détecté. Vous pouvez saisir les meshName manuellement ci-dessous.',
        );
      }
    } catch (erreur) {
      URL.revokeObjectURL(urlLocale);
      setModelUrl(undefined);
      setNomFichierGlb(null);
      setErreurGlb(
        erreur instanceof Error
          ? `Impossible de lire le fichier .glb : ${erreur.message}`
          : 'Le fichier .glb semble corrompu ou illisible.',
      );
    } finally {
      setAnalyseEnCours(false);
    }
  };

  const retirerFichierGlb = () => {
    setModelUrl(undefined);
    setNomFichierGlb(null);
    setFichierGlbEnAttente(null);
    setErreurGlb(null);
    if (inputFichierRef.current) inputFichierRef.current.value = '';
  };

  /* ---------------- Édition des lignes de nomenclature ---------------- */
  const mettreAJourLigne = <K extends keyof LignePieceForm>(id: string, champ: K, valeur: LignePieceForm[K]) => {
    setLignesPieces((precedent) =>
      precedent.map((ligne) => (ligne.id === id ? { ...ligne, [champ]: valeur } : ligne)),
    );
  };

  const appliquerPrereglage = (id: string, vecteur: Vector3Tuple) => {
    setLignesPieces((precedent) =>
      precedent.map((ligne) =>
        ligne.id === id
          ? { ...ligne, x: String(vecteur[0]), y: String(vecteur[1]), z: String(vecteur[2]) }
          : ligne,
      ),
    );
  };

  const ajouterLigneManuelle = () => {
    setLignesPieces((precedent) => [...precedent, creerLignePiece('', precedent.length)]);
  };

  const retirerLigne = (id: string) => {
    setLignesPieces((precedent) => precedent.filter((ligne) => ligne.id !== id));
  };

  /* ---------------- Enregistrement dans le store ---------------- */
  const soumettreArme = async (evenement: FormEvent<HTMLFormElement>) => {
    evenement.preventDefault();
    setErreurFormulaire(null);
    setSuccesFormulaire(null);

    const nomPropre = nom.trim();
    const refPropre = reference.trim().toUpperCase();
    const descPropre = description.trim();
    const prixNumerique = Math.max(0, Math.round(parserNombre(prixBase, 0)));

    if (!nomPropre || !refPropre || !descPropre) {
      setErreurFormulaire('Renseignez le nom, la référence et la description de l’arme.');
      return;
    }

    if (lignesPieces.length === 0) {
      setErreurFormulaire('Ajoutez au moins une pièce dans la nomenclature technique.');
      return;
    }

    const nomsMeshVus = new Set<string>();
    const piecesValidees: WeaponPart[] = [];

    for (const ligne of lignesPieces) {
      const meshPropre = ligne.meshName.trim();
      const pieceNomPropre = ligne.nomPiece.trim();
      if (!meshPropre || !pieceNomPropre) {
        setErreurFormulaire('Chaque ligne de nomenclature doit comporter un meshName et un nom commercial.');
        return;
      }
      if (nomsMeshVus.has(meshPropre)) {
        setErreurFormulaire(`Le meshName « ${meshPropre} » apparaît plusieurs fois dans la nomenclature.`);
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
        positionExplode: [parserNombre(ligne.x, 0), parserNombre(ligne.y, 0), parserNombre(ligne.z, 0)],
      });
    }

    setEnregistrementEnCours(true);
    try {
      let urlFinale = modelUrl;
      if (fichierGlbEnAttente) {
        const upload = await televerserModele(fichierGlbEnAttente, refPropre);
        if (!upload.ok) {
          setErreurFormulaire(upload.erreur);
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
        pieces: piecesValidees,
      };

      const resultat = armeEnEditionId
        ? await modifierArme(armeEnEditionId, donneesArme)
        : await ajouterArme(donneesArme);

      if (!resultat.ok) {
        setErreurFormulaire(resultat.erreur);
        toastError(resultat.erreur, 'Enregistrement refusé');
        return;
      }

      const messageConfirmation = armeEnEditionId
        ? `Modifications enregistrées pour « ${nomPropre} » (${refPropre}).`
        : `Arme « ${nomPropre} » (${refPropre}) ajoutée au catalogue.`;

      reinitialiserFormulaire();
      setSuccesFormulaire(messageConfirmation);
      toastSuccess(messageConfirmation, armeEnEditionId ? 'Arme modifiée' : 'Arme ajoutée');
    } finally {
      setEnregistrementEnCours(false);
    }
  };

  /* ---------------- Actions catalogue existant ---------------- */
  const basculerStatutArme = async (weaponId: string, statutActuel: WeaponStatus) => {
    const nouveauStatut: WeaponStatus = statutActuel === 'Disponible' ? 'Sur devis' : 'Disponible';
    const resultat = await modifierArme(weaponId, { statut: nouveauStatut });
    if (!resultat.ok) {
      setErreurFormulaire(resultat.erreur);
      toastError(resultat.erreur, 'Modification refusée');
      return;
    }
    if (nouveauStatut === 'Sur devis') {
      toastWarning('Statut basculé sur « Sur devis ».', 'Statut mis à jour');
    } else {
      toastSuccess('Statut basculé sur « Disponible ».', 'Statut mis à jour');
    }
  };

  const confirmerSuppression = async (weaponId: string) => {
    if (armeEnEditionId === weaponId) reinitialiserFormulaire();
    const resultat = await supprimerArme(weaponId);
    if (!resultat.ok) {
      setErreurFormulaire(resultat.erreur);
      toastError(resultat.erreur, 'Suppression refusée');
    } else {
      toastSuccess('Arme supprimée du catalogue.', 'Suppression effectuée');
    }
    setIdConfirmationSuppression(null);
  };

  const classeChamp =
    'mt-1 w-full border border-ink bg-paper px-3 py-2 text-sm outline-none placeholder:text-ink/40 focus:border-accent focus:ring-1 focus:ring-accent';

  return (
    <div className="mx-auto max-w-7xl px-6 py-10">
      <button
        type="button"
        onClick={() => onNavigate({ page: 'catalogue' })}
        className="mb-6 inline-flex items-center gap-2 border border-ink px-3.5 py-1.5 text-sm font-medium transition-colors hover:bg-ink hover:text-paper"
      >
        <ArrowLeft className="size-4" aria-hidden />
        Retour au catalogue
      </button>

      <header className="border-b border-ink pb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-accent-dark">
          Espace Armurier · Administration
        </p>
        <h1 className="mt-2 font-serif text-4xl font-bold md:text-5xl">
          Import 3D (.glb) &amp; gestion du catalogue
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-ink/70">
          Importez un modèle 3D au format glTF binaire (.glb) pour extraire automatiquement ses maillages,
          configurez les vecteurs d&apos;éclatement et publiez la fiche dans le catalogue.
        </p>
      </header>

      {/* ---------------- Section 1 & 2 : Formulaire + Mapping ---------------- */}
      <form ref={formulaireRef} onSubmit={soumettreArme} className="mt-8 scroll-mt-24 space-y-8">
        <section aria-label="Informations générales et import GLB" className="border border-ink bg-paper p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-serif text-2xl font-semibold">
                {armeEnEditionId ? '1. Modifier une arme existante' : '1. Nouvelle arme & fichier 3D'}
              </h2>
              {armeEnEditionId && (
                <p className="mt-1 text-xs font-medium text-accent-dark">
                  Mode édition actif : vous pouvez modifier toutes les informations, remplacer le .glb et ajuster la nomenclature.
                </p>
              )}
            </div>

            {armeEnEditionId && (
              <button
                type="button"
                onClick={reinitialiserFormulaire}
                className="inline-flex items-center gap-1.5 border border-ink px-3 py-1.5 text-xs font-medium transition-colors hover:bg-ink hover:text-paper"
              >
                <X className="size-3.5" aria-hidden />
                Annuler la modification
              </button>
            )}
          </div>

          <div className="mt-5 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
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
                step={1000}
                required
                value={prixBase}
                onChange={(e) => setPrixBase(e.target.value)}
                placeholder="Ex. 1500000"
                className={`${classeChamp} font-mono`}
              />
            </label>

            <label className="block text-xs font-semibold uppercase tracking-wider text-ink/70">
              Catégorie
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
              Statut commercial
              <select
                value={statut}
                onChange={(e) => setStatut(e.target.value as WeaponStatus)}
                className={classeChamp}
              >
                <option value="Disponible">Disponible</option>
                <option value="Sur devis">Sur devis</option>
              </select>
            </label>

            <div className="block text-xs font-semibold uppercase tracking-wider text-ink/70">
              <span>Modèle 3D (.glb uniquement)</span>
              <div className="mt-1 flex items-center gap-2">
                <label className="flex flex-1 cursor-pointer items-center justify-center gap-2 border border-dashed border-ink bg-[#FAFAFA] px-3 py-2 text-xs font-medium normal-case tracking-normal transition-colors hover:border-accent hover:text-accent-dark">
                  <Upload className="size-4 shrink-0" aria-hidden />
                  <span className="truncate">
                    {analyseEnCours
                      ? 'Extraction des maillages…'
                      : nomFichierGlb ?? 'Importer un fichier .glb'}
                  </span>
                  <input
                    ref={inputFichierRef}
                    type="file"
                    accept=".glb"
                    onChange={auChangementFichier}
                    className="sr-only"
                  />
                </label>

                {nomFichierGlb && (
                  <button
                    type="button"
                    onClick={retirerFichierGlb}
                    title="Retirer le fichier .glb"
                    aria-label="Retirer le fichier .glb"
                    className="inline-flex size-9 items-center justify-center border border-ink hover:bg-ink hover:text-paper"
                  >
                    <X className="size-4" aria-hidden />
                  </button>
                )}
              </div>
            </div>
          </div>

          <label className="mt-5 block text-xs font-semibold uppercase tracking-wider text-ink/70">
            Description technique *
            <textarea
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Calibre, mécanisme, usage prévu et caractéristiques principales…"
              className={classeChamp}
            />
          </label>

          {nomFichierGlb && !erreurGlb && (
            <p className="mt-3 flex items-center gap-2 text-xs font-medium text-accent-dark">
              <FileBox className="size-4" aria-hidden />
              Fichier <strong>{nomFichierGlb}</strong> analysé : {lignesPieces.length} maillage
              {lignesPieces.length > 1 ? 's' : ''} prêt{lignesPieces.length > 1 ? 's' : ''} pour le mapping.
            </p>
          )}

          {erreurGlb && (
            <p role="alert" className="mt-3 flex items-center gap-2 border border-ink bg-[#FAFAFA] px-3 py-2 text-xs">
              <AlertTriangle className="size-4 shrink-0 text-accent-dark" aria-hidden />
              {erreurGlb}
            </p>
          )}
        </section>

        {/* ---------------- Section 2 : Mapping de la nomenclature ---------------- */}
        <section aria-label="Tableau de mapping de la nomenclature" className="border border-ink bg-paper">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink px-6 py-4">
            <div>
              <h2 className="font-serif text-2xl font-semibold">2. Mapping de la nomenclature 3D</h2>
              <p className="mt-0.5 text-xs text-ink/60">
                Associez chaque <code className="font-mono">meshName</code> à sa désignation commerciale et son vecteur d&apos;éclatement.
              </p>
            </div>

            <button
              type="button"
              onClick={ajouterLigneManuelle}
              className="inline-flex items-center gap-2 border border-ink bg-paper px-3.5 py-2 text-xs font-semibold uppercase tracking-wider transition-colors hover:bg-ink hover:text-paper"
            >
              <Plus className="size-4" aria-hidden />
              Ajouter une pièce
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-ink bg-[#FAFAFA] text-[11px] uppercase tracking-wider text-ink/70">
                  <th scope="col" className="px-3 py-2.5 font-semibold">
                    meshName
                  </th>
                  <th scope="col" className="px-3 py-2.5 font-semibold">
                    Nom commercial &amp; rôle technique
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-center font-semibold">
                    Rempl.
                  </th>
                  <th scope="col" className="px-3 py-2.5 font-semibold">
                    Prix (FCFA)
                  </th>
                  <th scope="col" className="px-3 py-2.5 font-semibold">
                    Vecteur d&apos;éclatement (X, Y, Z)
                  </th>
                  <th scope="col" className="w-10 px-2 py-2.5">
                    <span className="sr-only">Retirer</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/20">
                {lignesPieces.map((ligne, index) => (
                  <tr key={ligne.id} className="align-top">
                    <td className="w-40 px-3 py-3">
                      <span className="mb-1 block font-mono text-[10px] text-ink/50">
                        Étape {index + 1}
                      </span>
                      <input
                        type="text"
                        required
                        value={ligne.meshName}
                        onChange={(e) => mettreAJourLigne(ligne.id, 'meshName', e.target.value)}
                        placeholder="ex. canon"
                        aria-label={`meshName étape ${index + 1}`}
                        className="w-full border border-ink bg-paper px-2 py-1.5 font-mono text-xs outline-none focus:border-accent"
                      />
                    </td>

                    <td className="min-w-60 px-3 py-3">
                      <input
                        type="text"
                        required
                        value={ligne.nomPiece}
                        onChange={(e) => mettreAJourLigne(ligne.id, 'nomPiece', e.target.value)}
                        placeholder="Nom commercial de la pièce"
                        aria-label={`Nom commercial étape ${index + 1}`}
                        className="w-full border border-ink bg-paper px-2 py-1.5 text-xs font-medium outline-none focus:border-accent"
                      />
                      <input
                        type="text"
                        value={ligne.roleDescription}
                        onChange={(e) => mettreAJourLigne(ligne.id, 'roleDescription', e.target.value)}
                        placeholder="Rôle technique (ex. Guide le projectile…)"
                        aria-label={`Rôle technique étape ${index + 1}`}
                        className="mt-1.5 w-full border border-ink/40 bg-paper px-2 py-1 text-xs outline-none focus:border-accent"
                      />
                    </td>

                    <td className="px-3 py-4 text-center">
                      <input
                        type="checkbox"
                        checked={ligne.remplacable}
                        onChange={(e) => mettreAJourLigne(ligne.id, 'remplacable', e.target.checked)}
                        aria-label={`Pièce ${ligne.nomPiece || index + 1} remplaçable`}
                        className="size-4 accent-accent"
                      />
                    </td>

                    <td className="w-32 px-3 py-3">
                      <input
                        type="number"
                        min={0}
                        step={1000}
                        value={ligne.prixUnitaire}
                        onChange={(e) => mettreAJourLigne(ligne.id, 'prixUnitaire', e.target.value)}
                        aria-label={`Prix unitaire étape ${index + 1}`}
                        className="w-full border border-ink bg-paper px-2 py-1.5 font-mono text-xs outline-none focus:border-accent"
                      />
                    </td>

                    <td className="min-w-64 px-3 py-3">
                      <div className="grid grid-cols-3 gap-1.5">
                        {(['x', 'y', 'z'] as const).map((axe) => (
                          <label key={axe} className="flex items-center border border-ink bg-paper px-1.5 py-1">
                            <span className="mr-1 font-mono text-[10px] font-bold uppercase text-ink/50">
                              {axe}
                            </span>
                            <input
                              type="number"
                              step={0.1}
                              value={ligne[axe]}
                              onChange={(e) => mettreAJourLigne(ligne.id, axe, e.target.value)}
                              className="w-full bg-transparent font-mono text-xs outline-none"
                            />
                          </label>
                        ))}
                      </div>

                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {PREREGLAGES_VECTEURS.map((p) => (
                          <button
                            key={p.libelle}
                            type="button"
                            onClick={() => appliquerPrereglage(ligne.id, p.vecteur)}
                            className="border border-ink/40 px-1.5 py-0.5 text-[10px] font-medium transition-colors hover:border-accent hover:bg-accent hover:text-paper"
                          >
                            {p.libelle}
                          </button>
                        ))}
                      </div>
                    </td>

                    <td className="px-2 py-3 text-center">
                      <button
                        type="button"
                        onClick={() => retirerLigne(ligne.id)}
                        disabled={lignesPieces.length <= 1}
                        title="Supprimer cette ligne"
                        aria-label={`Supprimer la pièce étape ${index + 1}`}
                        className="inline-flex size-7 items-center justify-center border border-transparent text-ink/60 transition-colors hover:border-ink hover:bg-ink hover:text-paper disabled:pointer-events-none disabled:opacity-25"
                      >
                        <Trash2 className="size-3.5" aria-hidden />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-ink bg-[#FAFAFA] px-6 py-4">
            <div className="text-xs">
              {erreurFormulaire && (
                <p role="alert" className="font-medium text-accent-dark">
                  {erreurFormulaire}
                </p>
              )}
              {succesFormulaire && (
                <p role="status" className="flex items-center gap-2 font-medium text-ink">
                  <CheckCircle2 className="size-4 text-accent-dark" aria-hidden />
                  {succesFormulaire}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {armeEnEditionId && (
                <button
                  type="button"
                  onClick={reinitialiserFormulaire}
                  className="border border-ink bg-paper px-4 py-2.5 text-sm font-medium transition-colors hover:bg-ink hover:text-paper"
                >
                  Annuler
                </button>
              )}
              <button
                type="submit"
                disabled={analyseEnCours || enregistrementEnCours}
                className="inline-flex items-center gap-2 bg-accent px-6 py-2.5 text-sm font-semibold text-paper transition-colors hover:bg-accent-dark disabled:opacity-40"
              >
                {armeEnEditionId
                  ? 'Enregistrer les modifications'
                  : 'Enregistrer l’arme dans le catalogue'}
              </button>
            </div>
          </div>
        </section>
      </form>

      {/* ---------------- Section 3 : Gestion du catalogue existant ---------------- */}
      <section aria-label="Catalogue existant" className="mt-12 border border-ink bg-paper">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink px-6 py-4">
          <h2 className="font-serif text-2xl font-semibold">3. Catalogue existant</h2>
          <span className="font-mono text-xs text-ink/60">
            {weapons.length} arme{weapons.length > 1 ? 's' : ''} référencée{weapons.length > 1 ? 's' : ''}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-ink bg-[#FAFAFA] text-[11px] uppercase tracking-wider text-ink/70">
                <th scope="col" className="px-4 py-2.5 font-semibold">
                  Arme
                </th>
                <th scope="col" className="px-3 py-2.5 font-semibold">
                  Catégorie
                </th>
                <th scope="col" className="px-3 py-2.5 font-semibold">
                  Modèle 3D
                </th>
                <th scope="col" className="px-3 py-2.5 text-right font-semibold">
                  Prix de base
                </th>
                <th scope="col" className="px-3 py-2.5 font-semibold">
                  Statut
                </th>
                <th scope="col" className="px-4 py-2.5 text-right font-semibold">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/20">
              {weapons.map((weapon) => {
                const surDevis = weapon.statut === 'Sur devis';
                const enConfirmation = idConfirmationSuppression === weapon.id;

                return (
                  <tr key={weapon.id} className="hover:bg-[#FAFAFA]">
                    <td className="px-4 py-3.5">
                      <p className="font-mono text-xs text-ink/60">{weapon.reference}</p>
                      <p className="font-semibold">{weapon.nom}</p>
                      <p className="text-xs text-ink/60">{weapon.pieces.length} pièces</p>
                    </td>

                    <td className="px-3 py-3.5">
                      <span className="border border-ink px-2 py-0.5 text-[11px] font-medium uppercase tracking-widest">
                        {weapon.categorie}
                      </span>
                    </td>

                    <td className="px-3 py-3.5 text-xs text-ink/70">
                      {weapon.modelUrl ? (
                        <span className="font-mono text-accent-dark">Fichier .glb</span>
                      ) : (
                        <span>Procédural</span>
                      )}
                    </td>

                    <td className="whitespace-nowrap px-3 py-3.5 text-right font-mono text-xs font-semibold">
                      {formaterPrix(weapon.prixBase)}
                    </td>

                    <td className="px-3 py-3.5">
                      <button
                        type="button"
                        onClick={() => basculerStatutArme(weapon.id, weapon.statut)}
                        title="Cliquer pour basculer Disponible / Sur devis"
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-widest text-paper transition-opacity hover:opacity-85 ${
                          surDevis ? 'bg-ink' : 'bg-accent'
                        }`}
                      >
                        <RefreshCw className="size-3" aria-hidden />
                        {weapon.statut}
                      </button>
                    </td>

                    <td className="whitespace-nowrap px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => chargerPourEdition(weapon)}
                          className={`inline-flex items-center gap-1.5 border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                            armeEnEditionId === weapon.id
                              ? 'border-accent bg-accent text-paper'
                              : 'border-ink hover:bg-ink hover:text-paper'
                          }`}
                        >
                          <Pencil className="size-3.5" aria-hidden />
                          Modifier
                        </button>

                        <button
                          type="button"
                          onClick={() => onNavigate({ page: 'produit', weaponId: weapon.id })}
                          className="inline-flex items-center gap-1.5 border border-ink px-2.5 py-1.5 text-xs font-medium transition-colors hover:bg-ink hover:text-paper"
                        >
                          <Box className="size-3.5" aria-hidden />
                          Voir 3D
                        </button>

                        {enConfirmation ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => confirmerSuppression(weapon.id)}
                              className="bg-ink px-2.5 py-1.5 text-xs font-semibold text-paper hover:bg-accent"
                            >
                              Confirmer
                            </button>
                            <button
                              type="button"
                              onClick={() => setIdConfirmationSuppression(null)}
                              className="border border-ink px-2 py-1.5 text-xs hover:bg-[#FAFAFA]"
                            >
                              Annuler
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setIdConfirmationSuppression(weapon.id)}
                            aria-label={`Supprimer ${weapon.nom}`}
                            title="Supprimer du catalogue"
                            className="inline-flex size-8 items-center justify-center border border-ink text-ink/70 transition-colors hover:bg-ink hover:text-paper"
                          >
                            <Trash2 className="size-3.5" aria-hidden />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
