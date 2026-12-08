import { useMemo, useRef, useState } from 'react';
import { ArrowRight, Search, X } from 'lucide-react';
import { HeroPreview3D } from '../components/HeroPreview3D';
import { WeaponCard } from '../components/WeaponCard';
import { useApp } from '../context/useApp';
import type { Weapon } from '../types/domain';
import type { Navigate } from '../types/navigation';

/* ---------------------------------------------------------------
   Page Catalogue : section Hero éditoriale + Nos gammes & filtres.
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
  const sectionGammes = useRef<HTMLElement>(null);

  const armesVisibles = useMemo(
    () => weapons.filter((w) => w.visible !== false),
    [weapons],
  );

  const armeHero = useMemo(
    () =>
      armesVisibles.find((w) => `${w.nom} ${w.reference}`.toLowerCase().includes('flare')) ??
      armesVisibles.find((w) => Boolean(w.modelUrl)) ??
      armesVisibles.find((w) => w.reference === 'FA-556') ??
      armesVisibles[0],
    [armesVisibles],
  );

  const resultats = useMemo(() => {
    const terme = normaliser(recherche);
    return armesVisibles.filter(
      (w) =>
        correspondAuFiltre(w, filtre) &&
        (terme === '' ||
          normaliser(w.nom).includes(terme) ||
          normaliser(w.reference).includes(terme)),
    );
  }, [armesVisibles, filtre, recherche]);

  const compter = (f: Filtre) => armesVisibles.filter((w) => correspondAuFiltre(w, f)).length;

  const defilerVersCatalogue = () => {
    sectionGammes.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div>
      {/* ---------------- Section 1 : Hero éditorial sur fond contrasté & quadrillé ---------------- */}
      <section
        aria-label="Présentation 3D weapons"
        className="relative overflow-hidden border-b border-border-subtle bg-paper dark:border-[#2C2C32]"
        style={{
          backgroundImage:
            'radial-gradient(circle at 82% 28%, rgba(249,115,22,0.09), transparent 48%), linear-gradient(to right, rgba(128,128,128,0.09) 1px, transparent 1px), linear-gradient(to bottom, rgba(128,128,128,0.09) 1px, transparent 1px)',
          backgroundSize: '100% 100%, 36px 36px, 36px 36px',
        }}
      >
        <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-10 sm:px-6 sm:py-14 lg:grid-cols-[1.05fr_1.15fr] lg:py-20">
          <div>
            <h1 className="font-serif text-3xl font-bold leading-[1.08] tracking-tight sm:text-5xl lg:text-[54px]">
              L&apos;armurerie interactive de précision.
            </h1>

            <p className="mt-4 max-w-lg text-sm leading-relaxed text-ink/70 sm:mt-5 sm:text-lg">
              Explorez, configurez, demandez votre devis.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3 sm:mt-8">
              <button
                type="button"
                onClick={defilerVersCatalogue}
                className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-accent px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-accent-dark"
              >
                Explorer le catalogue
                <ArrowRight className="size-4" aria-hidden />
              </button>
            </div>
          </div>

          <HeroPreview3D
            weapon={armeHero}
            onInspecter={(weaponId) => onNavigate({ page: 'produit', weaponId })}
          />
        </div>
      </section>

      {/* ---------------- Section 2 : Catalogue d'armes, filtres pilules et grille ---------------- */}
      <section
        ref={sectionGammes}
        id="catalogue-armes"
        className="mx-auto max-w-7xl scroll-mt-24 px-4 py-10 sm:px-6 sm:py-12"
      >
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0">
            <h2 className="font-serif text-3xl font-bold tracking-tight sm:text-4xl">
              Catalogue d&apos;armes
            </h2>

            <div
              role="group"
              aria-label="Filtrer le catalogue"
              className="mt-4 flex flex-nowrap items-center gap-2 overflow-x-auto pb-1.5 sm:flex-wrap sm:overflow-visible sm:pb-0"
            >
              {FILTRES.map((f) => {
                const actif = f === filtre;
                return (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setFiltre(f)}
                    aria-pressed={actif}
                    className={`inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-semibold transition-all ${
                      actif
                        ? 'border-ink bg-ink text-paper ring-2 ring-accent/40'
                        : 'border-border-subtle bg-paper text-ink/80 hover:border-accent hover:text-accent dark:border-[#27272A]'
                    }`}
                  >
                    <span>{f}</span>
                    <span className={`text-[11px] ${actif ? 'opacity-65' : 'opacity-45'}`}>
                      {compter(f)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Barre de recherche à droite */}
          <label className="relative flex w-full items-center lg:w-72">
            <span className="sr-only">Rechercher par nom ou référence</span>
            <Search
              className="pointer-events-none absolute left-3 size-4 text-ink/45"
              aria-hidden
            />
            <input
              type="search"
              value={recherche}
              onChange={(e) => setRecherche(e.target.value)}
              placeholder="Rechercher un modèle ou réf.…"
              className="min-h-10 w-full rounded-lg border border-border-subtle bg-paper py-2 pl-9 pr-9 text-sm outline-none transition-colors placeholder:text-ink/40 focus:border-accent dark:border-[#27272A]"
            />
            {recherche && (
              <button
                type="button"
                onClick={() => setRecherche('')}
                className="absolute right-2.5 p-1 text-ink/45 hover:text-ink"
                aria-label="Effacer la recherche"
              >
                <X className="size-4" aria-hidden />
              </button>
            )}
          </label>
        </div>

        {/* Grille produits */}
        {resultats.length > 0 ? (
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {resultats.map((weapon) => (
              <WeaponCard
                key={weapon.id}
                weapon={weapon}
                onInspecter={(weaponId) => onNavigate({ page: 'produit', weaponId })}
              />
            ))}
          </div>
        ) : (
          <div className="mt-8 rounded-2xl border border-dashed border-border-subtle px-6 py-16 text-center dark:border-[#27272A]">
            <p className="font-serif text-2xl font-semibold">Aucune arme ne correspond.</p>
            <p className="mt-2 text-sm text-ink/60">Modifiez le filtre ou le terme recherché.</p>
            <button
              type="button"
              onClick={() => {
                setFiltre('Tout');
                setRecherche('');
              }}
              className="mt-6 rounded-lg border border-border-subtle px-4 py-2 text-sm font-medium transition-colors hover:border-accent hover:text-accent dark:border-[#27272A]"
            >
              Réinitialiser les filtres
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
