import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, ShieldCheck, Wrench } from 'lucide-react';
import { useApp } from '../context/useApp';
import { ACHETEUR_TEST, ARMURIER_TEST } from '../data/mockUsers';
import type { User, UserRole } from '../types/domain';

/* ---------------------------------------------------------------
   Sélecteur de profil rapide (tests et démonstration).
   --------------------------------------------------------------- */

interface OptionProfil {
  role: UserRole;
  libelle: string;
  utilisateur: User;
}

const OPTIONS: OptionProfil[] = [
  { role: 'BUYER', libelle: 'Acheteur agréé (Licenced Buyer)', utilisateur: ACHETEUR_TEST },
  { role: 'ARMORER', libelle: 'Armurier (Admin)', utilisateur: ARMURIER_TEST },
];

function IconeRole({ role }: { role: UserRole }) {
  return role === 'ARMORER' ? (
    <Wrench className="size-4" aria-hidden />
  ) : (
    <ShieldCheck className="size-4" aria-hidden />
  );
}

export function ProfileSwitcher() {
  const { utilisateur, connecterProfilTest } = useApp();
  const [ouvert, setOuvert] = useState(false);
  const conteneur = useRef<HTMLDivElement>(null);

  // Fermeture du menu au clic extérieur ou à la touche Échap.
  useEffect(() => {
    if (!ouvert) return;
    const auClic = (evenement: MouseEvent) => {
      if (conteneur.current && !conteneur.current.contains(evenement.target as Node)) {
        setOuvert(false);
      }
    };
    const auClavier = (evenement: KeyboardEvent) => {
      if (evenement.key === 'Escape') setOuvert(false);
    };
    document.addEventListener('mousedown', auClic);
    document.addEventListener('keydown', auClavier);
    return () => {
      document.removeEventListener('mousedown', auClic);
      document.removeEventListener('keydown', auClavier);
    };
  }, [ouvert]);

  const optionActive = OPTIONS.find((o) => o.role === utilisateur?.role);

  return (
    <div ref={conteneur} className="relative">
      <button
        type="button"
        onClick={() => setOuvert((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={ouvert}
        className="flex items-center gap-3 border border-ink px-3 py-1.5 text-left transition-colors hover:bg-ink hover:text-paper"
      >
        {utilisateur && <IconeRole role={utilisateur.role} />}
        <span className="flex flex-col leading-tight">
          <span className="text-xs font-semibold">{optionActive?.libelle ?? 'Visiteur'}</span>
          <span className="font-mono text-[11px] opacity-70">
            {utilisateur?.numeroLicence ?? 'Aucune licence'}
          </span>
        </span>
        <ChevronDown className={`size-4 transition-transform ${ouvert ? 'rotate-180' : ''}`} aria-hidden />
      </button>

      {ouvert && (
        <ul
          role="listbox"
          aria-label="Choisir un profil"
          className="absolute right-0 z-50 mt-1 w-72 border border-ink bg-paper"
        >
          {OPTIONS.map((option) => {
            const actif = option.role === utilisateur?.role;
            return (
              <li key={option.role} role="option" aria-selected={actif}>
                <button
                  type="button"
                  onClick={() => {
                    connecterProfilTest(option.role);
                    setOuvert(false);
                  }}
                  className={`flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors hover:bg-accent/10 ${
                    actif ? 'text-accent-dark' : ''
                  }`}
                >
                  <IconeRole role={option.role} />
                  <span className="flex flex-1 flex-col leading-tight">
                    <span className="text-sm font-medium">{option.libelle}</span>
                    <span className="font-mono text-[11px] opacity-70">
                      Licence : {option.utilisateur.numeroLicence}
                    </span>
                  </span>
                  {actif && <Check className="size-4" aria-hidden />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
