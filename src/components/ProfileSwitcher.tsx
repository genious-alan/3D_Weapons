import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ChevronDown, LogIn, LogOut, ShieldCheck, UserPlus, Wrench } from 'lucide-react';
import { useApp } from '../context/useApp';
import type { UserRole } from '../types/domain';

/* ---------------------------------------------------------------
   Composant d'authentification Supabase (Connexion / Inscription / Profil).
   --------------------------------------------------------------- */

type ModeAuth = 'connexion' | 'inscription';

function IconeRole({ role }: { role: UserRole }) {
  return role === 'ARMORER' ? (
    <Wrench className="size-4" aria-hidden />
  ) : (
    <ShieldCheck className="size-4" aria-hidden />
  );
}

export function ProfileSwitcher() {
  const { utilisateur, connecter, inscrire, deconnecter } = useApp();
  const [ouvert, setOuvert] = useState(false);
  const [mode, setMode] = useState<ModeAuth>('connexion');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nom, setNom] = useState('');
  const [role, setRole] = useState<UserRole>('BUYER');
  const [numeroLicence, setNumeroLicence] = useState('');

  const [enCours, setEnCours] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const conteneur = useRef<HTMLDivElement>(null);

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

  const reinitialiserMessages = () => {
    setErreur(null);
    setInfo(null);
  };

  const soumettre = async (evenement: FormEvent<HTMLFormElement>) => {
    evenement.preventDefault();
    reinitialiserMessages();

    if (!email.trim() || !password) {
      setErreur('Renseignez votre email et votre mot de passe.');
      return;
    }

    if (mode === 'inscription') {
      if (!nom.trim()) {
        setErreur('Renseignez votre nom complet.');
        return;
      }
      if (password.length < 6) {
        setErreur('Le mot de passe doit contenir au moins 6 caractères.');
        return;
      }
      if (role === 'ARMORER' && !numeroLicence.trim()) {
        setErreur("Un numéro d'habilitation est obligatoire pour un compte Armurier.");
        return;
      }
    }

    setEnCours(true);
    try {
      const resultat =
        mode === 'connexion'
          ? await connecter(email.trim(), password)
          : await inscrire({
              email: email.trim(),
              password,
              nom: nom.trim(),
              role,
              numeroLicence: numeroLicence.trim() || undefined,
            });

      if (!resultat.ok) {
        setErreur(resultat.erreur);
        return;
      }

      if (resultat.info) {
        setInfo(resultat.info);
        setPassword('');
        return;
      }

      setPassword('');
      setOuvert(false);
    } finally {
      setEnCours(false);
    }
  };

  const lancerDeconnexion = async () => {
    setEnCours(true);
    try {
      await deconnecter();
      setOuvert(false);
    } finally {
      setEnCours(false);
    }
  };

  const libelleRole =
    utilisateur?.role === 'ARMORER' ? 'Armurier (Admin)' : 'Acheteur agréé';

  return (
    <div ref={conteneur} className="relative">
      <button
        type="button"
        onClick={() => {
          reinitialiserMessages();
          setOuvert((o) => !o);
        }}
        aria-expanded={ouvert}
        className="flex items-center gap-3 border border-ink px-3 py-1.5 text-left transition-colors hover:bg-ink hover:text-paper"
      >
        {utilisateur ? (
          <>
            <IconeRole role={utilisateur.role} />
            <span className="flex flex-col leading-tight">
              <span className="text-xs font-semibold">{utilisateur.nom}</span>
              <span className="font-mono text-[11px] opacity-70">
                {utilisateur.numeroLicence ?? libelleRole}
              </span>
            </span>
          </>
        ) : (
          <>
            <LogIn className="size-4" aria-hidden />
            <span className="text-xs font-semibold">Connexion</span>
          </>
        )}
        <ChevronDown
          className={`size-4 transition-transform ${ouvert ? 'rotate-180' : ''}`}
          aria-hidden
        />
      </button>

      {ouvert && (
        <div className="absolute right-0 z-50 mt-1 w-80 border border-ink bg-paper p-4 shadow-sm">
          {utilisateur ? (
            <div className="space-y-3">
              <div className="border-b border-ink/20 pb-3">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <IconeRole role={utilisateur.role} />
                  <span>{utilisateur.nom}</span>
                </div>
                <p className="mt-1 text-xs opacity-70">{utilisateur.email}</p>
                <p className="mt-1 font-mono text-[11px] opacity-80">
                  Rôle : {libelleRole}
                </p>
                <p className="font-mono text-[11px] opacity-80">
                  Licence : {utilisateur.numeroLicence ?? 'Non renseignée'}
                </p>
              </div>

              <button
                type="button"
                disabled={enCours}
                onClick={() => void lancerDeconnexion()}
                className="flex w-full items-center justify-center gap-2 border border-ink px-3 py-2 text-xs font-semibold transition-colors hover:bg-ink hover:text-paper disabled:opacity-50"
              >
                <LogOut className="size-3.5" aria-hidden />
                Se déconnecter
              </button>
            </div>
          ) : (
            <div>
              <div className="mb-3 grid grid-cols-2 border border-ink">
                <button
                  type="button"
                  onClick={() => {
                    setMode('connexion');
                    reinitialiserMessages();
                  }}
                  className={`flex items-center justify-center gap-1.5 py-1.5 text-xs font-semibold transition-colors ${
                    mode === 'connexion' ? 'bg-ink text-paper' : 'hover:bg-ink/5'
                  }`}
                >
                  <LogIn className="size-3.5" aria-hidden />
                  Connexion
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('inscription');
                    reinitialiserMessages();
                  }}
                  className={`flex items-center justify-center gap-1.5 border-l border-ink py-1.5 text-xs font-semibold transition-colors ${
                    mode === 'inscription' ? 'bg-ink text-paper' : 'hover:bg-ink/5'
                  }`}
                >
                  <UserPlus className="size-3.5" aria-hidden />
                  Inscription
                </button>
              </div>

              <form onSubmit={(e) => void soumettre(e)} className="space-y-2.5">
                {mode === 'inscription' && (
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider opacity-70">
                      Nom complet
                    </label>
                    <input
                      type="text"
                      required
                      value={nom}
                      onChange={(e) => setNom(e.target.value)}
                      placeholder="Ex. Paul Biya / Atelier Mbarga"
                      className="w-full border border-ink/40 bg-paper px-2.5 py-1.5 text-xs focus:border-ink focus:outline-none"
                    />
                  </div>
                )}

                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider opacity-70">
                    Email
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nom@domaine.com"
                    className="w-full border border-ink/40 bg-paper px-2.5 py-1.5 text-xs focus:border-ink focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider opacity-70">
                    Mot de passe
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="6 caractères minimum"
                    className="w-full border border-ink/40 bg-paper px-2.5 py-1.5 text-xs focus:border-ink focus:outline-none"
                  />
                </div>

                {mode === 'inscription' && (
                  <>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider opacity-70">
                        Profil
                      </label>
                      <select
                        value={role}
                        onChange={(e) => setRole(e.target.value as UserRole)}
                        className="w-full border border-ink/40 bg-paper px-2.5 py-1.5 text-xs focus:border-ink focus:outline-none"
                      >
                        <option value="BUYER">Acheteur agréé (BUYER)</option>
                        <option value="ARMORER">Armurier / Admin (ARMORER)</option>
                      </select>
                    </div>

                    <div>
                      <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider opacity-70">
                        Numéro de licence {role === 'ARMORER' ? '*' : '(requis pour devis)'}
                      </label>
                      <input
                        type="text"
                        required={role === 'ARMORER'}
                        value={numeroLicence}
                        onChange={(e) => setNumeroLicence(e.target.value)}
                        placeholder={role === 'ARMORER' ? 'ARM-CM-2026-001' : 'LIC-CM-2026-042'}
                        className="w-full border border-ink/40 bg-paper px-2.5 py-1.5 font-mono text-xs focus:border-ink focus:outline-none"
                      />
                    </div>
                  </>
                )}

                {erreur && (
                  <p className="border border-red-700/40 bg-red-50 px-2.5 py-1.5 text-xs text-red-800">
                    {erreur}
                  </p>
                )}

                {info && (
                  <p className="border border-emerald-700/40 bg-emerald-50 px-2.5 py-1.5 text-xs text-emerald-900">
                    {info}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={enCours}
                  className="w-full bg-ink py-2 text-xs font-semibold text-paper transition-opacity hover:opacity-90 disabled:opacity-50"
                >
                  {enCours
                    ? 'Patientez...'
                    : mode === 'connexion'
                      ? 'Se connecter'
                      : 'Créer le compte'}
                </button>
              </form>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
