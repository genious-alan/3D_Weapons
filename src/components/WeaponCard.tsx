import { useEffect, useState } from 'react';
import { Box, Check, ShoppingCart } from 'lucide-react';
import { useApp } from '../context/useApp';
import type { Weapon } from '../types/domain';
import { formaterPrix } from '../utils/format';

/* ---------------------------------------------------------------
   Carte produit du catalogue.
   --------------------------------------------------------------- */

interface WeaponCardProps {
  weapon: Weapon;
  onInspecter: (weaponId: string) => void;
}

type Retour = { type: 'succes' } | { type: 'erreur'; message: string } | null;

export function WeaponCard({ weapon, onInspecter }: WeaponCardProps) {
  const { ajouterArmeAuPanier } = useApp();
  const [retour, setRetour] = useState<Retour>(null);
  const surDevis = weapon.statut === 'Sur devis';

  // Le message de confirmation disparaît après quelques secondes.
  useEffect(() => {
    if (!retour) return;
    const minuterie = window.setTimeout(() => setRetour(null), 2500);
    return () => window.clearTimeout(minuterie);
  }, [retour]);

  const ajouter = () => {
    const resultat = ajouterArmeAuPanier(weapon);
    setRetour(resultat.ok ? { type: 'succes' } : { type: 'erreur', message: resultat.erreur });
  };

  return (
    <article className="group flex flex-col border border-ink bg-paper transition-shadow hover:shadow-[4px_4px_0_0_#0A0A0A]">
      {/* Visuel : référence éditoriale en attendant l'aperçu 3D */}
      <button
        type="button"
        onClick={() => onInspecter(weapon.id)}
        className="relative flex aspect-[4/3] items-center justify-center border-b border-ink bg-[repeating-linear-gradient(135deg,transparent_0_11px,#0a0a0a0d_11px_12px)]"
        aria-label={`Inspecter ${weapon.nom} en 3D`}
      >
        <span className="font-serif text-5xl font-bold tracking-wider transition-colors group-hover:text-accent">
          {weapon.reference}
        </span>
        <span className="absolute left-3 top-3 border border-ink bg-paper px-2 py-0.5 text-[11px] font-medium uppercase tracking-widest">
          {weapon.categorie}
        </span>
        <span
          className={`absolute right-3 top-3 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-widest text-paper ${
            surDevis ? 'bg-ink' : 'bg-accent'
          }`}
        >
          {weapon.statut}
        </span>
      </button>

      <div className="flex flex-1 flex-col gap-3 p-5">
        <div>
          <p className="font-mono text-xs text-ink/60">Réf. {weapon.reference}</p>
          <h3 className="mt-1 text-xl font-semibold leading-snug">{weapon.nom}</h3>
        </div>

        <p className="line-clamp-3 text-sm text-ink/70">{weapon.description}</p>

        <p className="text-xs text-ink/60">{weapon.pieces.length} pièces référencées</p>

        <div className="mt-auto flex items-baseline justify-between border-t border-ink pt-3">
          <span className="text-xs uppercase tracking-widest text-ink/60">Prix</span>
          <span className="text-lg font-semibold">
            {surDevis ? 'Sur devis' : formaterPrix(weapon.prixBase)}
          </span>
        </div>

        <div className="grid grid-cols-[1fr_auto] gap-2">
          <button
            type="button"
            onClick={() => onInspecter(weapon.id)}
            className="flex items-center justify-center gap-2 bg-accent px-4 py-2.5 text-sm font-semibold text-paper transition-colors hover:bg-accent-dark"
          >
            <Box className="size-4" aria-hidden />
            Inspecter en 3D
          </button>
          <button
            type="button"
            onClick={ajouter}
            className="flex items-center justify-center gap-2 border border-ink px-3 py-2.5 text-sm font-medium transition-colors hover:bg-ink hover:text-paper"
            aria-label={`Ajouter ${weapon.nom} au panier`}
            title="Ajouter au panier"
          >
            {retour?.type === 'succes' ? (
              <Check className="size-4" aria-hidden />
            ) : (
              <ShoppingCart className="size-4" aria-hidden />
            )}
          </button>
        </div>

        <p role="status" className="min-h-4 text-xs">
          {retour?.type === 'succes' && <span className="text-accent-dark">Ajouté au panier.</span>}
          {retour?.type === 'erreur' && <span className="text-ink">{retour.message}</span>}
        </p>
      </div>
    </article>
  );
}
