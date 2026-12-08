import { Box, Check, FileText, ShoppingCart } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useApp } from '../context/useApp';
import { useToast } from '../context/useToast';
import type { Weapon } from '../types/domain';
import { formaterPrix } from '../utils/format';

/* ---------------------------------------------------------------
   Carte produit épurée du catalogue (charte 3D weapons).
   --------------------------------------------------------------- */

interface WeaponCardProps {
  weapon: Weapon;
  onInspecter: (weaponId: string) => void;
}

/** Déduit le type éditorial d'une arme pour le sous-titre « Catégorie • Type ». */
function determinerTypeArme(weapon: Weapon): string {
  const texte = `${weapon.nom} ${weapon.reference}`.toLowerCase();
  if (texte.includes('pistolet') || texte.includes('tp-') || texte.includes('glock')) {
    return 'Pistolet';
  }
  if (texte.includes('assaut') || texte.includes('fa-') || texte.includes('ar-')) {
    return "Fusil d'assaut";
  }
  if (texte.includes('précision') || texte.includes('precision') || texte.includes('sniper') || texte.includes('pr-')) {
    return 'Fusil de précision';
  }
  return 'Arme technique';
}

/** Silhouette vectorielle technique adaptée au type d'arme. */
function SilhouetteArme({ weapon }: { weapon: Weapon }) {
  const type = determinerTypeArme(weapon);

  if (type === 'Pistolet') {
    return (
      <svg
        viewBox="0 0 220 120"
        className="h-28 w-44 text-ink/85 transition-transform duration-300 group-hover:scale-105"
        fill="none"
        aria-hidden
      >
        <path
          d="M42 36 H168 V56 H112 L98 96 H72 L82 58 H42 Z"
          fill="currentColor"
          fillOpacity="0.14"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <rect x="48" y="42" width="114" height="6" rx="1" fill="currentColor" fillOpacity="0.35" />
        <path d="M112 56 H128 L124 72 H106" stroke="currentColor" strokeWidth="2" />
        <circle cx="116" cy="64" r="2.5" fill="#F97316" />
      </svg>
    );
  }

  if (type === "Fusil d'assaut") {
    return (
      <svg
        viewBox="0 0 260 120"
        className="h-28 w-52 text-ink/85 transition-transform duration-300 group-hover:scale-105"
        fill="none"
        aria-hidden
      >
        <path
          d="M20 50 H56 L72 44 H166 V52 H234 V58 H166 V64 H140 L146 92 H130 L122 64 H94 L86 84 H74 L78 64 H56 L20 72 Z"
          fill="currentColor"
          fillOpacity="0.14"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <rect x="92" y="34" width="38" height="10" rx="2" stroke="currentColor" strokeWidth="2" />
        <circle cx="111" cy="39" r="2.5" fill="#F97316" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 260 120"
      className="h-28 w-52 text-ink/85 transition-transform duration-300 group-hover:scale-105"
      fill="none"
      aria-hidden
    >
      <path
        d="M18 54 H68 L84 48 H152 V53 H244 V58 H152 V64 H108 L96 74 H74 L58 64 H18 Z"
        fill="currentColor"
        fillOpacity="0.14"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <rect x="88" y="34" width="54" height="9" rx="3" stroke="currentColor" strokeWidth="2" />
      <line x1="100" y1="43" x2="100" y2="48" stroke="currentColor" strokeWidth="2" />
      <line x1="130" y1="43" x2="130" y2="48" stroke="currentColor" strokeWidth="2" />
      <circle cx="115" cy="38.5" r="2.5" fill="#F97316" />
    </svg>
  );
}

export function WeaponCard({ weapon, onInspecter }: WeaponCardProps) {
  const { ajouterArmeAuPanier } = useApp();
  const { toastSuccess, toastWarning, toastError } = useToast();
  const [ajoute, setAjoute] = useState(false);

  const surDevis = weapon.statut === 'Sur devis';
  const typeArme = determinerTypeArme(weapon);

  useEffect(() => {
    if (!ajoute) return;
    const minuterie = window.setTimeout(() => setAjoute(false), 2000);
    return () => window.clearTimeout(minuterie);
  }, [ajoute]);

  const ajouter = () => {
    const resultat = ajouterArmeAuPanier(weapon);
    if (!resultat.ok) {
      toastError(resultat.erreur, 'Ajout impossible');
      return;
    }
    setAjoute(true);
    if (surDevis) {
      toastWarning(`« ${weapon.nom} » ajoutée au panier (tarif sur devis).`, 'Article sur devis');
    } else {
      toastSuccess(`« ${weapon.nom} » ajoutée au panier.`, 'Panier mis à jour');
    }
  };

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-border-subtle bg-paper shadow-[0_1px_3px_rgba(10,10,10,0.05)] transition-all duration-200 hover:-translate-y-0.5 hover:border-accent/60 hover:shadow-lg dark:border-[#2C2C32] dark:bg-[#131316] dark:shadow-none dark:hover:border-accent/60">
      {/* Zone visuelle supérieure */}
      <button
        type="button"
        onClick={() => onInspecter(weapon.id)}
        aria-label={`Voir la fiche 3D de ${weapon.nom}`}
        className="relative flex aspect-[4/3] w-full flex-col items-center justify-center border-b border-border-subtle bg-surface px-4 dark:border-[#2C2C32] dark:bg-[#1C1C21]"
        style={{
          backgroundImage:
            'radial-gradient(circle at 50% 45%, rgba(249,115,22,0.05), transparent 65%), linear-gradient(to right, rgba(128,128,128,0.07) 1px, transparent 1px), linear-gradient(to bottom, rgba(128,128,128,0.07) 1px, transparent 1px)',
          backgroundSize: '100% 100%, 24px 24px, 24px 24px',
        }}
      >
        {/* Badge discret "3D preview" en haut à gauche */}
        <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full border border-border-subtle bg-paper/90 px-2.5 py-0.5 text-[11px] font-medium text-ink/75 dark:border-[#27272A] dark:bg-[#141416]/90">
          <Box className="size-3 text-accent" aria-hidden />
          3D preview
        </span>

        {/* Référence technique discrète en haut à droite */}
        <span className="absolute right-3 top-3 font-mono text-[10px] font-semibold uppercase tracking-wider text-ink/45">
          {weapon.reference}
        </span>

        <SilhouetteArme weapon={weapon} />
      </button>

      {/* Corps de la carte */}
      <div className="flex flex-1 flex-col p-4">
        <h3 className="font-sans text-base font-bold leading-snug text-ink">{weapon.nom}</h3>
        <p className="mt-1 text-xs text-ink/60">
          {weapon.categorie} • {typeArme}
        </p>

        {/* Pied de carte : Prix / Sur devis à gauche + Voir la fiche en orange à droite */}
        <div className="mt-auto flex items-center justify-between gap-2 pt-4">
          {surDevis ? (
            <span className="inline-flex items-center gap-1.5 rounded-md border border-border-subtle bg-surface px-2.5 py-1 text-xs font-medium text-ink/80 dark:border-[#27272A] dark:bg-[#09090B]">
              <FileText className="size-3.5 text-amber-500" aria-hidden />
              Sur devis
            </span>
          ) : (
            <span className="text-sm font-bold text-ink">{formaterPrix(weapon.prixBase)}</span>
          )}

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={ajouter}
              aria-label={`Ajouter ${weapon.nom} au panier`}
              title="Ajouter au panier"
              className="flex size-8 items-center justify-center rounded-lg border border-border-subtle text-ink/75 transition-colors hover:border-accent hover:text-accent dark:border-[#27272A]"
            >
              {ajoute ? (
                <Check className="size-3.5 text-emerald-600" aria-hidden />
              ) : (
                <ShoppingCart className="size-3.5" aria-hidden />
              )}
            </button>

            <button
              type="button"
              onClick={() => onInspecter(weapon.id)}
              className="rounded-lg bg-accent px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-accent-dark"
            >
              Voir la fiche
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
