import { useToast } from '../context/useToast';
import { BrandLogo } from './BrandLogo';

/* ---------------------------------------------------------------
   Pied de page fixe (fond noir #0A0A0A, charte 3D weapons).
   --------------------------------------------------------------- */

const LIENS_LEGAUX = [
  { id: 'mentions', libelle: 'Mentions légales' },
  { id: 'cgu', libelle: 'CGU' },
  { id: 'confidentialite', libelle: 'Politique de confidentialité' },
  { id: 'contact', libelle: 'Contact' },
] as const;

export function Footer() {
  const { toastWarning } = useToast();

  return (
    <footer className="border-t border-[#27272A] bg-[#0A0A0A] text-[#FAFAFA]">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-8 gap-y-4 px-6 py-6 text-xs">
        {/* Gauche : Logo fixe */}
        <BrandLogo forceLightText size="sm" />

        {/* Centre : Liens légaux et contact */}
        <nav aria-label="Liens légaux" className="flex flex-wrap items-center justify-center gap-6">
          {LIENS_LEGAUX.map((lien) => (
            <button
              key={lien.id}
              type="button"
              onClick={() =>
                toastWarning(
                  `La rubrique « ${lien.libelle} » est réservée à la mise en production.`,
                  'Information',
                )
              }
              className="text-[#FAFAFA]/70 transition-colors hover:text-accent"
            >
              {lien.libelle}
            </button>
          ))}
        </nav>

        {/* Droite : Copyright */}
        <p className="text-[#FAFAFA]/60">© 2026 3D weapons — ENSPD Groupe 207</p>
      </div>
    </footer>
  );
}
