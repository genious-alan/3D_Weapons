import { createContext, useContext } from 'react';
import type { CartItem, Quote, User, UserRole, Weapon, WeaponPart } from '../types/domain';

/* ---------------------------------------------------------------
   Définition du contexte global et hook d'accès.
   (Séparé du Provider pour conserver le Fast Refresh de Vite.)
   --------------------------------------------------------------- */

/** Résultat d'une action métier soumise à contrôle. */
export type ActionResult = { ok: true } | { ok: false; erreur: string };

/** Résultat de la génération d'un devis. */
export type QuoteResult = { ok: true; devis: Quote } | { ok: false; erreur: string };

/** Données d'une arme à créer (l'identifiant est généré par le store). */
export type NewWeapon = Omit<Weapon, 'id'>;

/** Champs modifiables d'une arme existante. */
export type WeaponUpdate = Partial<NewWeapon>;

/** État persisté de l'application. */
export interface AppState {
  utilisateur: User | null;
  weapons: Weapon[];
  panier: CartItem[];
  devis: Quote[];
}

/** Valeur exposée par le contexte. */
export interface AppContextValue extends AppState {
  /* Utilisateur */
  basculerProfil: () => void;
  connecterProfilTest: (role: UserRole) => void;
  deconnecter: () => void;

  /* Catalogue (réservé à l'Armurier) */
  ajouterArme: (arme: NewWeapon) => ActionResult;
  modifierArme: (id: string, modifications: WeaponUpdate) => ActionResult;
  supprimerArme: (id: string) => ActionResult;

  /* Panier */
  ajouterArmeAuPanier: (weapon: Weapon, quantite?: number) => ActionResult;
  ajouterPieceAuPanier: (weapon: Weapon, piece: WeaponPart, quantite?: number) => ActionResult;
  modifierQuantite: (itemId: string, quantite: number) => void;
  retirerDuPanier: (itemId: string) => void;
  viderPanier: () => void;

  /* Devis */
  genererDevis: () => QuoteResult;

  /* Démonstration */
  reinitialiserDonnees: () => void;
}

export const AppContext = createContext<AppContextValue | null>(null);

/** Accès au store global. Doit être utilisé sous <AppProvider>. */
export function useApp(): AppContextValue {
  const contexte = useContext(AppContext);
  if (!contexte) {
    throw new Error('useApp doit être utilisé à l\'intérieur de <AppProvider>.');
  }
  return contexte;
}
