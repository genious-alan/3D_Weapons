import { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { WeaponCard } from '../components/WeaponCard';
import { useApp } from '../context/useApp';
import type { Weapon } from '../types/domain';
import type { Navigate } from '../types/navigation';

/* ---------------------------------------------------------------
   Page Catalogue : en-tête, filtres, recherche et grille produits.
   --------------------------------------------------------------- */

type Filtre = 'Tout' | 'Civil' | 'Militaire' | 'Disponible' | 'Sur devis';

const FILTRES: Filtre[] = ['Tout', 'Civil', 'Militaire', 'Disponible', 'Sur devis'];

function correspondAuFiltre(weapon: Weapon, filtre: Filtre): boolean {
  switch (filtre) {
    case 'Tout':
      return true;
    case 'Civil':
    case 'Militaire':
      return weapon.categorie === filtre;
    case 'Disponible':
    case 'Sur devis':
      return weapon.statut === filtre;
  }
}

/** Normalise une chaîne pour une recherche insensible à la casse et aux accents. */
function normaliser(texte: string): string {
  return texte.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();
}

interface CatalogPageProps {
  onNavigate: Navigate;
}

export function CatalogPage({ onNavigate }: CatalogPageProps) {
  const { weapons } = useApp();
  const [filtre, setFiltre] = useState<Filtre>('Tout');
  const [recherche, setRecherche] = useState('');

  const resultats = useMemo(() => {
    const terme = normaliser(recherche);
    return weapons.filter(
      (w) =>
        correspondAuFiltre(w, filtre) &&
        (terme === '' || normaliser(w.nom).includes(terme) || normaliser(w.reference).includes(terme)),
    );
  }, [weapons, filtre, recherche]);

  const compter = (f: Filtre) => weapons.filter((w) => correspondAuFiltre(w, f)).length;

  return (
    <div className="mx-auto max-w-7xl px-6 py-12">
      {/* En-tête éditorial */}
      <header className="grid gap-6 border-b border-ink pb-10 md:grid-cols-[2fr_1fr] md:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-accent-dark">
            Catalogue d'armement
          </p>
          <h1 className="mt-3 text-5xl font-bold leading-[1.05] md:text-6xl">
            Inspecter chaque pièce,
            <br />
            <span className="italic font-normal">avant toute acquisition.</span>
          </h1>
        </div>
        <p className="text-sm leading-relaxed text-ink/70">
          Armes civiles et militaires présentées en trois dimensions. Décomposez chaque modèle pièce
          par pièce, consultez sa nomenclature technique et composez votre devis.
        </p>
      </header>

      {/* Filtres et recherche */}
      <div className="flex flex-col gap-4 border-b border-ink py-5 lg:flex-row lg:items-center lg:justify-between">
        <div role="group" aria-label="Filtrer le catalogue" className="flex flex-wrap gap-2">
          {FILTRES.map((f) => {
            const actif = f === filtre;
            return (
              <button
                key={f}
                type="button"
                onClick={() => setFiltre(f)}
                aria-pressed={actif}
                className={`border px-4 py-1.5 text-sm font-medium transition-colors ${
                  actif
                    ? 'border-ink bg-ink text-paper'
                    : 'border-ink bg-paper hover:border-accent hover:text-accent-dark'
                }`}
              >
                {f}
                <span className={`ml-2 text-xs ${actif ? 'text-paper/60' : 'text-ink/40'}`}>{compter(f)}</span>
              </button>
            );
          })}
        </div>

        <label className="relative flex w-full items-center lg:w-80">
          <span className="sr-only">Rechercher par nom ou référence</span>
          <Search className="pointer-events-none absolute left-3 size-4 text-ink/50" aria-hidden />
          <input
            type="search"
            value={recherche}
            onChange={(e) => setRecherche(e.target.value)}
            placeholder="Rechercher un nom ou une référence…"
            className="w-full border border-ink bg-paper py-2 pl-9 pr-9 text-sm outline-none placeholder:text-ink/40 focus:border-accent focus:ring-1 focus:ring-accent"
          />
          {recherche && (
            <button
              type="button"
              onClick={() => setRecherche('')}
              className="absolute right-2 p-1 text-ink/50 hover:text-ink"
              aria-label="Effacer la recherche"
            >
              <X className="size-4" aria-hidden />
            </button>
          )}
        </label>
      </div>

      <p className="py-4 text-xs uppercase tracking-widest text-ink/60" aria-live="polite">
        {resultats.length} arme{resultats.length > 1 ? 's' : ''} affichée{resultats.length > 1 ? 's' : ''}
      </p>

      {/* Grille produits */}
      {resultats.length > 0 ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {resultats.map((weapon) => (
            <WeaponCard
              key={weapon.id}
              weapon={weapon}
              onInspecter={(weaponId) => onNavigate({ page: 'produit', weaponId })}
            />
          ))}
        </div>
      ) : (
        <div className="border border-dashed border-ink px-6 py-16 text-center">
          <p className="font-serif text-2xl">Aucune arme ne correspond.</p>
          <p className="mt-2 text-sm text-ink/60">Modifiez le filtre ou le terme recherché.</p>
          <button
            type="button"
            onClick={() => {
              setFiltre('Tout');
              setRecherche('');
            }}
            className="mt-6 border border-ink px-4 py-2 text-sm font-medium hover:bg-ink hover:text-paper"
          >
            Réinitialiser les filtres
          </button>
        </div>
      )}
    </div>
  );
}
