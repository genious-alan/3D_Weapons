/* ---------------------------------------------------------------
   Utilitaires de formatage.
   --------------------------------------------------------------- */

const formateurNombre = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 });

/** Formate un montant en francs CFA, ex. « 1 850 000 FCFA ». */
export function formaterPrix(montant: number): string {
  return `${formateurNombre.format(montant)} FCFA`;
}
