/* ---------------------------------------------------------------
   Routes de l'application (navigation interne sans rechargement).
   --------------------------------------------------------------- */

export type HelpTab = 'faq' | 'contact' | 'confidentialite' | 'mentions';

export type Route =
  | { page: 'catalogue' }
  | { page: 'produit'; weaponId: string }
  | { page: 'panier' }
  | { page: 'armurier' }
  | { page: 'aide'; tab?: HelpTab };

/** Fonction de navigation transmise aux composants. */
export type Navigate = (route: Route) => void;
