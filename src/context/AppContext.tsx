import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { ACHETEUR_TEST, ARMURIER_TEST } from '../data/mockUsers';
import { supabase } from '../lib/supabase';
import {
  getCurrentUser,
  getProfile,
  signIn,
  signOut,
  signUp,
  type SignUpParams,
} from '../services/authService';
import { createQuote, fetchQuotes } from '../services/quotesService';
import {
  createWeapon,
  deleteWeapon,
  fetchWeapons,
  updateWeapon,
  uploadWeaponModel,
} from '../services/weaponsService';
import type { CartItem, Quote, User, UserRole, Weapon, WeaponPart } from '../types/domain';
import {
  AppContext,
  type ActionResult,
  type AppContextValue,
  type NewWeapon,
  type QuoteResult,
  type UploadResult,
  type WeaponUpdate,
} from './useApp';

/* ---------------------------------------------------------------
   Store global connecté à Supabase (Auth + PostgreSQL + Storage).
   Seul le panier reste persisté localement dans localStorage.
   --------------------------------------------------------------- */

const CLE_PANIER = '3d-weapons:panier:v1';

function chargerPanier(): CartItem[] {
  try {
    const brut = localStorage.getItem(CLE_PANIER);
    if (!brut) return [];
    const donnees: unknown = JSON.parse(brut);
    return Array.isArray(donnees) ? (donnees as CartItem[]) : [];
  } catch {
    return [];
  }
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

function messageErreur(err: unknown, defaut: string): string {
  return err instanceof Error ? err.message : defaut;
}

const REFUS_ARMURIER = {
  ok: false,
  erreur: 'Action réservée aux armuriers habilités.',
} as const;

export function AppProvider({ children }: { children: ReactNode }) {
  const [utilisateur, setUtilisateur] = useState<User | null>(null);
  const [weapons, setWeapons] = useState<Weapon[]>([]);
  const [panier, setPanier] = useState<CartItem[]>(chargerPanier);
  const [devis, setDevis] = useState<Quote[]>([]);
  const [chargement, setChargement] = useState(true);
  const [erreurGlobale, setErreurGlobale] = useState<string | null>(null);

  // Persistance locale du panier uniquement.
  useEffect(() => {
    localStorage.setItem(CLE_PANIER, JSON.stringify(panier));
  }, [panier]);

  const rafraichirCatalogue = useCallback(async () => {
    const liste = await fetchWeapons();
    setWeapons(liste);
  }, []);

  // Chargement initial (session Auth + catalogue PostgreSQL) et écoute temps réel de l'Auth.
  useEffect(() => {
    let actif = true;

    async function initialiser() {
      setChargement(true);
      setErreurGlobale(null);
      try {
        const [user, catalogue] = await Promise.all([getCurrentUser(), fetchWeapons()]);
        if (!actif) return;
        setUtilisateur(user);
        setWeapons(catalogue);
        if (user) {
          const listeDevis = await fetchQuotes();
          if (actif) setDevis(listeDevis);
        }
      } catch (err) {
        if (actif) setErreurGlobale(messageErreur(err, 'Erreur de connexion à Supabase.'));
      } finally {
        if (actif) setChargement(false);
      }
    }

    void initialiser();

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session?.user) {
        setUtilisateur(null);
        setDevis([]);
        return;
      }
      void (async () => {
        try {
          const profil = await getProfile(session.user.id);
          if (!actif) return;
          setUtilisateur(profil);
          if (profil) {
            const listeDevis = await fetchQuotes();
            if (actif) setDevis(listeDevis);
          }
        } catch {
          // Silencieux : le profil peut encore être en cours de création.
        }
      })();
    });

    return () => {
      actif = false;
      subscription.subscription.unsubscribe();
    };
  }, []);

  const estArmurierHabilite =
    utilisateur?.role === 'ARMORER' && Boolean(utilisateur.numeroLicence?.trim());

  /* ---------------- Authentification ---------------- */

  const connecter = useCallback(async (email: string, password: string): Promise<ActionResult> => {
    try {
      const profil = await signIn(email, password);
      setUtilisateur(profil);
      const listeDevis = await fetchQuotes();
      setDevis(listeDevis);
      return { ok: true };
    } catch (err) {
      return { ok: false, erreur: messageErreur(err, 'Échec de la connexion.') };
    }
  }, []);

  const inscrire = useCallback(async (params: SignUpParams): Promise<ActionResult> => {
    try {
      const resultat = await signUp(params);
      if (resultat.emailConfirmationRequired) {
        return {
          ok: true,
          info: 'Compte créé. Vérifiez votre boîte mail pour confirmer votre adresse avant de vous connecter.',
        };
      }
      setUtilisateur(resultat.user);
      if (resultat.user) {
        const listeDevis = await fetchQuotes();
        setDevis(listeDevis);
      }
      return { ok: true };
    } catch (err) {
      return { ok: false, erreur: messageErreur(err, "Échec de l'inscription.") };
    }
  }, []);

  const deconnecter = useCallback(async () => {
    await signOut();
    setUtilisateur(null);
    setDevis([]);
  }, []);

  /* ---------------- Compatibilité transitoire (Étape D) ---------------- */

  const connecterProfilTest = useCallback((role: UserRole) => {
    setUtilisateur(role === 'ARMORER' ? ARMURIER_TEST : ACHETEUR_TEST);
  }, []);

  const basculerProfil = useCallback(() => {
    setUtilisateur((u) => (u?.role === 'BUYER' ? ARMURIER_TEST : ACHETEUR_TEST));
  }, []);

  /* ---------------- Catalogue (PostgreSQL + Storage) ---------------- */

  const ajouterArme = useCallback(
    async (arme: NewWeapon): Promise<ActionResult> => {
      if (!estArmurierHabilite) return REFUS_ARMURIER;
      if (weapons.some((w) => w.reference === arme.reference)) {
        return { ok: false, erreur: `La référence « ${arme.reference} » existe déjà.` };
      }
      try {
        const creee = await createWeapon(arme);
        setWeapons((prev) => [...prev, creee]);
        return { ok: true };
      } catch (err) {
        return { ok: false, erreur: messageErreur(err, "Impossible d'ajouter l'arme.") };
      }
    },
    [estArmurierHabilite, weapons],
  );

  const modifierArme = useCallback(
    async (id: string, modifications: WeaponUpdate): Promise<ActionResult> => {
      if (!estArmurierHabilite) return REFUS_ARMURIER;
      if (!weapons.some((w) => w.id === id)) {
        return { ok: false, erreur: 'Arme introuvable.' };
      }
      if (
        modifications.reference !== undefined &&
        weapons.some((w) => w.id !== id && w.reference === modifications.reference)
      ) {
        return { ok: false, erreur: `La référence « ${modifications.reference} » existe déjà.` };
      }
      try {
        const maj = await updateWeapon(id, modifications);
        setWeapons((prev) => prev.map((w) => (w.id === id ? maj : w)));
        return { ok: true };
      } catch (err) {
        return { ok: false, erreur: messageErreur(err, "Impossible de modifier l'arme.") };
      }
    },
    [estArmurierHabilite, weapons],
  );

  const supprimerArme = useCallback(
    async (id: string): Promise<ActionResult> => {
      if (!estArmurierHabilite) return REFUS_ARMURIER;
      if (!weapons.some((w) => w.id === id)) {
        return { ok: false, erreur: 'Arme introuvable.' };
      }
      try {
        await deleteWeapon(id);
        setWeapons((prev) => prev.filter((w) => w.id !== id));
        setPanier((prev) => prev.filter((item) => item.weaponId !== id));
        return { ok: true };
      } catch (err) {
        return { ok: false, erreur: messageErreur(err, "Impossible de supprimer l'arme.") };
      }
    },
    [estArmurierHabilite, weapons],
  );

  const televerserModele = useCallback(
    async (file: File, reference: string): Promise<UploadResult> => {
      if (!estArmurierHabilite) return REFUS_ARMURIER;
      try {
        const url = await uploadWeaponModel(file, reference || 'weapon');
        return { ok: true, url };
      } catch (err) {
        return { ok: false, erreur: messageErreur(err, "Échec de l'upload du fichier .glb.") };
      }
    },
    [estArmurierHabilite],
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
      setPanier((prev) => fusionnerLigne(prev, ligne));
      return { ok: true };
    },
    [utilisateur],
  );

  const ajouterPieceAuPanier = useCallback(
    (weapon: Weapon, piece: WeaponPart, quantite = 1): ActionResult => {
      if (!utilisateur) return { ok: false, erreur: 'Connectez-vous pour ajouter au panier.' };
      if (!piece.remplacable) {
        return {
          ok: false,
          erreur: `« ${piece.nomPiece} » est une pièce fixe, non vendue séparément.`,
        };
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
        surDevis: weapon.statut === 'Sur devis',
      };
      setPanier((prev) => fusionnerLigne(prev, ligne));
      return { ok: true };
    },
    [utilisateur],
  );

  const modifierQuantite = useCallback((itemId: string, quantite: number) => {
    setPanier((prev) =>
      quantite < 1
        ? prev.filter((item) => item.id !== itemId)
        : prev.map((item) => (item.id === itemId ? { ...item, quantite } : item)),
    );
  }, []);

  const retirerDuPanier = useCallback((itemId: string) => {
    setPanier((prev) => prev.filter((item) => item.id !== itemId));
  }, []);

  const viderPanier = useCallback(() => {
    setPanier([]);
  }, []);

  /* ---------------- Devis (PostgreSQL) ---------------- */

  const genererDevis = useCallback(async (): Promise<QuoteResult> => {
    if (!utilisateur) return { ok: false, erreur: 'Connectez-vous pour générer un devis.' };
    if (!utilisateur.numeroLicence?.trim()) {
      return {
        ok: false,
        erreur: 'Un numéro de licence valide est requis pour valider un devis.',
      };
    }
    if (panier.length === 0) return { ok: false, erreur: 'Le panier est vide.' };

    const numeroDevis = prochainNumeroDevis(devis, new Date().getFullYear());
    const totalFixe = panier
      .filter((item) => !item.surDevis)
      .reduce((total, item) => total + item.prixUnitaire * item.quantite, 0);
    const contientSurDevis = panier.some((item) => item.surDevis);

    try {
      const nouveauDevis = await createQuote({
        numeroDevis,
        client: utilisateur,
        items: panier,
        totalFixe,
        contientSurDevis,
      });
      setDevis((prev) => [nouveauDevis, ...prev]);
      setPanier([]);
      return { ok: true, devis: nouveauDevis };
    } catch (err) {
      return { ok: false, erreur: messageErreur(err, 'Impossible de sauvegarder le devis.') };
    }
  }, [utilisateur, panier, devis]);

  const reinitialiserDonnees = useCallback(() => {
    setPanier([]);
    void rafraichirCatalogue();
  }, [rafraichirCatalogue]);

  const valeur = useMemo<AppContextValue>(
    () => ({
      utilisateur,
      weapons,
      panier,
      devis,
      chargement,
      erreurGlobale,
      connecter,
      inscrire,
      deconnecter,
      basculerProfil,
      connecterProfilTest,
      rafraichirCatalogue,
      ajouterArme,
      modifierArme,
      supprimerArme,
      televerserModele,
      ajouterArmeAuPanier,
      ajouterPieceAuPanier,
      modifierQuantite,
      retirerDuPanier,
      viderPanier,
      genererDevis,
      reinitialiserDonnees,
    }),
    [
      utilisateur,
      weapons,
      panier,
      devis,
      chargement,
      erreurGlobale,
      connecter,
      inscrire,
      deconnecter,
      basculerProfil,
      connecterProfilTest,
      rafraichirCatalogue,
      ajouterArme,
      modifierArme,
      supprimerArme,
      televerserModele,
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
