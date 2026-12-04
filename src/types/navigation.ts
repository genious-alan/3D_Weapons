/* ---------------------------------------------------------------
   Routes de l'application (navigation interne sans rechargement).
   --------------------------------------------------------------- */

export type Route =
  | { page: 'catalogue' }
  | { page: 'produit'; weaponId: string }
  | { page: 'panier' }
  | { page: 'armurier' };

/** Fonction de navigation transmise aux composants. */
export type Navigate = (route: Route) => void;
