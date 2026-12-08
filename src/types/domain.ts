/* ---------------------------------------------------------------
   Types métier — Projet 3D Weapons
   Conformes au diagramme de classes UML du cahier des charges.
   --------------------------------------------------------------- */

/** Rôle d'un utilisateur authentifié. */
export type UserRole = 'BUYER' | 'ARMORER';

/** Catégorie réglementaire d'une arme. */
export type WeaponCategory = 'Civil' | 'Militaire';

/** Statut commercial d'une arme. */
export type WeaponStatus = 'Disponible' | 'Sur devis';

/** Vecteur 3D [x, y, z] (unités de la scène Three.js). */
export type Vector3Tuple = [number, number, number];

/** Utilisateur de la plateforme (Acheteur agréé ou Armurier). */
export interface User {
  id: string;
  nom: string;
  email: string;
  role: UserRole;
  /** Numéro de licence d'acquisition / d'habilitation armement. */
  numeroLicence?: string;
}

/** Pièce détachée composant une arme (ligne de nomenclature). */
export interface WeaponPart {
  id: string;
  nomPiece: string;
  /** Nom exact du maillage dans le fichier .glb (snake_case). */
  meshName: string;
  roleDescription: string;
  /** Indique si la pièce est remplaçable (vendue séparément) ou fixe. */
  remplacable: boolean;
  prixUnitaire: number;
  /** Déplacement appliqué à la pièce lors de l'éclatement. */
  positionExplode: Vector3Tuple;
}

/** Arme du catalogue. */
export interface Weapon {
  id: string;
  reference: string;
  nom: string;
  categorie: WeaponCategory;
  statut: WeaponStatus;
  prixBase: number;
  description: string;
  /** URL du modèle 3D (.glb). Absente : géométrie de substitution. */
  modelUrl?: string;
  /** Indique si l'arme est affichée dans le catalogue public (true par défaut). */
  visible?: boolean;
  /** Pièces dans l'ordre de démontage (étape 1 → n). */
  pieces: WeaponPart[];
}

/** Ligne du panier : arme complète ou pièce détachée. */
export interface CartItem {
  id: string;
  weaponId: string;
  /** Présent uniquement si la ligne concerne une pièce détachée. */
  partId?: string;
  nom: string;
  reference: string;
  quantite: number;
  prixUnitaire: number;
  surDevis: boolean;
}

/** Devis commercial généré à partir du panier. */
export interface Quote {
  id: string;
  /** Format DEV-AAAA-XXX. */
  numeroDevis: string;
  /** Date de création au format ISO 8601. */
  date: string;
  client: User;
  items: CartItem[];
  /** Somme des lignes à prix fixe (hors articles sur devis). */
  totalFixe: number;
  contientSurDevis: boolean;
}
