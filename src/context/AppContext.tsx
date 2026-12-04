import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { mockWeapons } from '../data/mockWeapons';
import { ACHETEUR_TEST, ARMURIER_TEST } from '../data/mockUsers';
import type { CartItem, Quote, UserRole, Weapon, WeaponPart } from '../types/domain';
import {
  AppContext,
  type ActionResult,
  type AppContextValue,
  type AppState,
  type NewWeapon,
  type QuoteResult,
  type WeaponUpdate,
} from './useApp';

/* ---------------------------------------------------------------
   Store global persisté dans le localStorage.
   --------------------------------------------------------------- */

const CLE_STOCKAGE = '3d-weapons:etat:v1';

/** État par défaut : profil Acheteur agréé et catalogue de démonstration. */
function etatInitial(): AppState {
  return {
    utilisateur: ACHETEUR_TEST,
    weapons: mockWeapons,
    panier: [],
    devis: [],
  };
}

/** Lecture de l'état sauvegardé, avec retour à l'état initial si corrompu. */
function chargerEtat(): AppState {
  try {
    const brut = localStorage.getItem(CLE_STOCKAGE);
    if (!brut) return etatInitial();
    const donnees: unknown = JSON.parse(brut);
    if (
      typeof donnees === 'object' &&
      donnees !== null &&
      'weapons' in donnees &&
      'panier' in donnees &&
      'devis' in donnees &&
      'utilisateur' in donnees &&
      Array.isArray(donnees.weapons) &&
      Array.isArray(donnees.panier) &&
      Array.isArray(donnees.devis)
    ) {
      return donnees as AppState;
    }
  } catch {
    // Données illisibles : on repart de l'état initial.
  }
  return etatInitial();
}

/** Génère un identifiant unique. */
function nouvelId(prefixe: string): string {
  return `${prefixe}-${crypto.randomUUID()}`;
}

/** Calcule le prochain numéro de devis au format DEV-AAAA-XXX. */
function prochainNumeroDevis(devis: Quote[], annee: number): string {
  const prefixe = `DEV-${annee}-`;
  const dernier = devis
    .filter((d) => d.numeroDevis.startsWith(prefixe))
    .map((d) => Number.parseInt(d.numeroDevis.slice(prefixe.length), 10))
    .filter((n) => Number.isFinite(n))
    .reduce((max, n) => Math.max(max, n), 0);
  return `${prefixe}${String(dernier + 1).padStart(3, '0')}`;
}

/** Ajoute une ligne au panier ou incrémente la quantité si elle existe déjà. */
function fusionnerLigne(panier: CartItem[], ligne: CartItem): CartItem[] {
  const existante = panier.find((item) => item.id === ligne.id);
  if (!existante) return [...panier, ligne];
  return panier.map((item) =>
    item.id === ligne.id ? { ...item, quantite: item.quantite + ligne.quantite } : item,
  );
}

const REFUS_ARMURIER: ActionResult = {
  ok: false,
  erreur: 'Action réservée aux armuriers habilités.',
};

export function AppProvider({ children }: { children: ReactNode }) {
  const [etat, setEtat] = useState<AppState>(chargerEtat);

  // Persistance automatique à chaque modification.
  useEffect(() => {
    localStorage.setItem(CLE_STOCKAGE, JSON.stringify(etat));
  }, [etat]);

  const { utilisateur } = etat;
  const estArmurierHabilite = utilisateur?.role === 'ARMORER' && Boolean(utilisateur.numeroLicence);

  /* ---------------- Utilisateur ---------------- */

  const connecterProfilTest = useCallback((role: UserRole) => {
    setEtat((e) => ({ ...e, utilisateur: role === 'ARMORER' ? ARMURIER_TEST : ACHETEUR_TEST }));
  }, []);

  const basculerProfil = useCallback(() => {
    setEtat((e) => ({
      ...e,
      utilisateur: e.utilisateur?.role === 'BUYER' ? ARMURIER_TEST : ACHETEUR_TEST,
    }));
  }, []);

  const deconnecter = useCallback(() => {
    setEtat((e) => ({ ...e, utilisateur: null }));
  }, []);

  /* ---------------- Catalogue ---------------- */

  const ajouterArme = useCallback(
    (arme: NewWeapon): ActionResult => {
      if (!estArmurierHabilite) return REFUS_ARMURIER;
      if (etat.weapons.some((w) => w.reference === arme.reference)) {
        return { ok: false, erreur: `La référence « ${arme.reference} » existe déjà.` };
      }
      setEtat((e) => ({ ...e, weapons: [...e.weapons, { ...arme, id: nouvelId('wpn') }] }));
      return { ok: true };
    },
    [estArmurierHabilite, etat.weapons],
  );

  const modifierArme = useCallback(
    (id: string, modifications: WeaponUpdate): ActionResult => {
      if (!estArmurierHabilite) return REFUS_ARMURIER;
      if (!etat.weapons.some((w) => w.id === id)) {
        return { ok: false, erreur: 'Arme introuvable.' };
      }
      if (
        modifications.reference !== undefined &&
        etat.weapons.some((w) => w.id !== id && w.reference === modifications.reference)
      ) {
        return { ok: false, erreur: `La référence « ${modifications.reference} » existe déjà.` };
      }
      setEtat((e) => ({
        ...e,
        weapons: e.weapons.map((w) => (w.id === id ? { ...w, ...modifications, id } : w)),
      }));
      return { ok: true };
    },
    [estArmurierHabilite, etat.weapons],
  );

  const supprimerArme = useCallback(
    (id: string): ActionResult => {
      if (!estArmurierHabilite) return REFUS_ARMURIER;
      if (!etat.weapons.some((w) => w.id === id)) {
        return { ok: false, erreur: 'Arme introuvable.' };
      }
      // Les lignes de panier liées à l'arme supprimée sont retirées.
      setEtat((e) => ({
        ...e,
        weapons: e.weapons.filter((w) => w.id !== id),
        panier: e.panier.filter((item) => item.weaponId !== id),
      }));
      return { ok: true };
    },
    [estArmurierHabilite, etat.weapons],
  );

  /* ---------------- Panier ---------------- */

  const ajouterArmeAuPanier = useCallback(
    (weapon: Weapon, quantite = 1): ActionResult => {
      if (!utilisateur) return { ok: false, erreur: 'Connectez-vous pour ajouter au panier.' };
      if (quantite < 1) return { ok: false, erreur: 'La quantité doit être au moins 1.' };
      const ligne: CartItem = {
        id: `arme:${weapon.id}`,
        weaponId: weapon.id,
        nom: weapon.nom,
        reference: weapon.reference,
        quantite,
        prixUnitaire: weapon.prixBase,
        surDevis: weapon.statut === 'Sur devis',
      };
      setEtat((e) => ({ ...e, panier: fusionnerLigne(e.panier, ligne) }));
      return { ok: true };
    },
    [utilisateur],
  );

  const ajouterPieceAuPanier = useCallback(
    (weapon: Weapon, piece: WeaponPart, quantite = 1): ActionResult => {
      if (!utilisateur) return { ok: false, erreur: 'Connectez-vous pour ajouter au panier.' };
      if (!piece.remplacable) {
        return { ok: false, erreur: `« ${piece.nomPiece} » est une pièce fixe, non vendue séparément.` };
      }
      if (quantite < 1) return { ok: false, erreur: 'La quantité doit être au moins 1.' };
      const ligne: CartItem = {
        id: `piece:${weapon.id}:${piece.id}`,
        weaponId: weapon.id,
        partId: piece.id,
        nom: `${piece.nomPiece} — ${weapon.nom}`,
        reference: `${weapon.reference}/${piece.meshName}`,
        quantite,
        prixUnitaire: piece.prixUnitaire,
        // Les pièces d'une arme « Sur devis » suivent le même régime commercial.
        surDevis: weapon.statut === 'Sur devis',
      };
      setEtat((e) => ({ ...e, panier: fusionnerLigne(e.panier, ligne) }));
      return { ok: true };
    },
    [utilisateur],
  );

  const modifierQuantite = useCallback((itemId: string, quantite: number) => {
    setEtat((e) => ({
      ...e,
      panier:
        quantite < 1
          ? e.panier.filter((item) => item.id !== itemId)
          : e.panier.map((item) => (item.id === itemId ? { ...item, quantite } : item)),
    }));
  }, []);

  const retirerDuPanier = useCallback((itemId: string) => {
    setEtat((e) => ({ ...e, panier: e.panier.filter((item) => item.id !== itemId) }));
  }, []);

  const viderPanier = useCallback(() => {
    setEtat((e) => ({ ...e, panier: [] }));
  }, []);

  /* ---------------- Devis ---------------- */

  const genererDevis = useCallback((): QuoteResult => {
    if (!utilisateur) return { ok: false, erreur: 'Connectez-vous pour générer un devis.' };
    if (utilisateur.role !== 'BUYER') {
      return { ok: false, erreur: 'La génération de devis est réservée aux acheteurs agréés.' };
    }
    if (!utilisateur.numeroLicence) {
      return { ok: false, erreur: 'Un numéro de licence valide est requis pour valider un devis.' };
    }
    if (etat.panier.length === 0) return { ok: false, erreur: 'Le panier est vide.' };

    const maintenant = new Date();
    const devis: Quote = {
      id: nouvelId('qte'),
      numeroDevis: prochainNumeroDevis(etat.devis, maintenant.getFullYear()),
      date: maintenant.toISOString(),
      client: utilisateur,
      items: etat.panier,
      totalFixe: etat.panier
        .filter((item) => !item.surDevis)
        .reduce((total, item) => total + item.prixUnitaire * item.quantite, 0),
      contientSurDevis: etat.panier.some((item) => item.surDevis),
    };
    setEtat((e) => ({ ...e, devis: [...e.devis, devis], panier: [] }));
    return { ok: true, devis };
  }, [utilisateur, etat.panier, etat.devis]);

  /* ---------------- Démonstration ---------------- */

  const reinitialiserDonnees = useCallback(() => {
    setEtat(etatInitial());
  }, []);

  const valeur = useMemo<AppContextValue>(
    () => ({
      ...etat,
      basculerProfil,
      connecterProfilTest,
      deconnecter,
      ajouterArme,
      modifierArme,
      supprimerArme,
      ajouterArmeAuPanier,
      ajouterPieceAuPanier,
      modifierQuantite,
      retirerDuPanier,
      viderPanier,
      genererDevis,
      reinitialiserDonnees,
    }),
    [
      etat,
      basculerProfil,
      connecterProfilTest,
      deconnecter,
      ajouterArme,
      modifierArme,
      supprimerArme,
      ajouterArmeAuPanier,
      ajouterPieceAuPanier,
      modifierQuantite,
      retirerDuPanier,
      viderPanier,
      genererDevis,
      reinitialiserDonnees,
    ],
  );

  return <AppContext.Provider value={valeur}>{children}</AppContext.Provider>;
}
