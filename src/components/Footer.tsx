import type { HelpTab, Navigate } from '../types/navigation';
import { BrandLogo } from './BrandLogo';

/* ---------------------------------------------------------------
   Pied de page fixe (fond noir #0A0A0A, charte 3D weapons).
   --------------------------------------------------------------- */

interface FooterProps {
  onNavigate: Navigate;
}

const LIENS_LEGAUX: { id: string; libelle: string; tab: HelpTab }[] = [
  { id: 'mentions', libelle: 'Mentions légales', tab: 'mentions' },
  { id: 'cgu', libelle: 'CGU', tab: 'mentions' },
  { id: 'confidentialite', libelle: 'Politique de confidentialité', tab: 'confidentialite' },
  { id: 'contact', libelle: 'Contact', tab: 'contact' },
];

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="border-t border-[#27272A] bg-[#0A0A0A] text-[#FAFAFA]">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-8 gap-y-4 px-6 py-6 text-xs">
        {/* Gauche : Logo fixe */}
        <button
          type="button"
          onClick={() => onNavigate({ page: 'catalogue' })}
          aria-label="Retour à l'accueil 3D weapons"
          className="transition-opacity hover:opacity-85"
        >
          <BrandLogo forceLightText size="sm" />
        </button>

        {/* Centre : Liens légaux et contact */}
        <nav aria-label="Liens légaux" className="flex flex-wrap items-center justify-center gap-6">
          {LIENS_LEGAUX.map((lien) => (
            <button
              key={lien.id}
              type="button"
              onClick={() => onNavigate({ page: 'aide', tab: lien.tab })}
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
