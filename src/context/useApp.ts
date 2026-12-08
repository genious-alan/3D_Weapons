import { createContext, useContext } from 'react';
import type { SignUpParams } from '../services/authService';
import type { CartItem, Quote, User, UserRole, Weapon, WeaponPart } from '../types/domain';

/* ---------------------------------------------------------------
   Définition du contexte global et hook d'accès.
   (Séparé du Provider pour conserver le Fast Refresh de Vite.)
   --------------------------------------------------------------- */

/** Résultat d'une action métier soumise à contrôle. */
export type ActionResult = { ok: true; info?: string } | { ok: false; erreur: string };

/** Résultat de la génération d'un devis. */
export type QuoteResult = { ok: true; devis: Quote } | { ok: false; erreur: string };

/** Résultat de l'upload d'un modèle 3D (.glb). */
export type UploadResult = { ok: true; url: string } | { ok: false; erreur: string };

/** Données d'une arme à créer (l'identifiant est généré par PostgreSQL). */
export type NewWeapon = Omit<Weapon, 'id'>;

/** Champs modifiables d'une arme existante. */
export type WeaponUpdate = Partial<NewWeapon>;

/** État global de l'application. */
export interface AppState {
  utilisateur: User | null;
  weapons: Weapon[];
  panier: CartItem[];
  devis: Quote[];
  chargement: boolean;
  erreurGlobale: string | null;
}

/** Valeur exposée par le contexte. */
export interface AppContextValue extends AppState {
  /* Authentification Supabase */
  connecter: (email: string, password: string) => Promise<ActionResult>;
  inscrire: (params: SignUpParams) => Promise<ActionResult>;
  deconnecter: () => Promise<void>;

  /* Compatibilité transitoire (remplacé à l'Étape D) */
  basculerProfil: () => void;
  connecterProfilTest: (role: UserRole) => void;

  /* Catalogue (réservé à l'Armurier habilité) */
  rafraichirCatalogue: () => Promise<void>;
  ajouterArme: (arme: NewWeapon) => Promise<ActionResult>;
  modifierArme: (id: string, modifications: WeaponUpdate) => Promise<ActionResult>;
  supprimerArme: (id: string) => Promise<ActionResult>;
  televerserModele: (file: File, reference: string) => Promise<UploadResult>;

  /* Panier (persisté en localStorage) */
  ajouterArmeAuPanier: (weapon: Weapon, quantite?: number) => ActionResult;
  ajouterPieceAuPanier: (weapon: Weapon, piece: WeaponPart, quantite?: number) => ActionResult;
  modifierQuantite: (itemId: string, quantite: number) => void;
  retirerDuPanier: (itemId: string) => void;
  viderPanier: () => void;

  /* Devis (persistés dans Supabase) */
  genererDevis: () => Promise<QuoteResult>;

  /* Démonstration */
  reinitialiserDonnees: () => void;
}

export const AppContext = createContext<AppContextValue | null>(null);

/** Accès au store global. Doit être utilisé sous <AppProvider>. */
export function useApp(): AppContextValue {
  const contexte = useContext(AppContext);
  if (!contexte) {
    throw new Error("useApp doit être utilisé à l'intérieur de <AppProvider>.");
  }
  return contexte;
}
