import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  Box,
  ChevronDown,
  Eye,
  EyeOff,
  LogIn,
  LogOut,
  ShieldCheck,
  Wrench,
  X,
} from 'lucide-react';
import { useApp } from '../context/useApp';
import { useToast } from '../context/useToast';
import type { UserRole } from '../types/domain';

/* ---------------------------------------------------------------
   Authentification Supabase : bouton de session + modal centré épuré.
   --------------------------------------------------------------- */

type ModeAuth = 'connexion' | 'inscription';

function IconeRole({ role }: { role: UserRole }) {
  return role === 'ARMORER' ? (
    <Wrench className="size-4 text-accent" aria-hidden />
  ) : (
    <ShieldCheck className="size-4 text-accent" aria-hidden />
  );
}

export function ProfileSwitcher() {
  const { utilisateur, connecter, inscrire, deconnecter } = useApp();
  const { toastSuccess, toastWarning, toastError } = useToast();

  const [menuProfilOuvert, setMenuProfilOuvert] = useState(false);
  const [modalAuthOuvert, setModalAuthOuvert] = useState(false);
  const [mode, setMode] = useState<ModeAuth>('connexion');

  const [nom, setNom] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [afficherMotDePasse, setAfficherMotDePasse] = useState(false);
  const [role, setRole] = useState<UserRole>('BUYER');
  const [numeroLicence, setNumeroLicence] = useState('');

  const [enCours, setEnCours] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const conteneurProfil = useRef<HTMLDivElement>(null);

  // Fermeture du menu profil au clic extérieur ou Échap
  useEffect(() => {
    if (!menuProfilOuvert) return;
    const auClic = (evenement: MouseEvent) => {
      if (conteneurProfil.current && !conteneurProfil.current.contains(evenement.target as Node)) {
        setMenuProfilOuvert(false);
      }
    };
    const auClavier = (evenement: KeyboardEvent) => {
      if (evenement.key === 'Escape') setMenuProfilOuvert(false);
    };
    document.addEventListener('mousedown', auClic);
    document.addEventListener('keydown', auClavier);
    return () => {
      document.removeEventListener('mousedown', auClic);
      document.removeEventListener('keydown', auClavier);
    };
  }, [menuProfilOuvert]);

  // Fermeture du modal Auth à la touche Échap
  useEffect(() => {
    if (!modalAuthOuvert) return;
    const auClavier = (evenement: KeyboardEvent) => {
      if (evenement.key === 'Escape') setModalAuthOuvert(false);
    };
    document.addEventListener('keydown', auClavier);
    return () => document.removeEventListener('keydown', auClavier);
  }, [modalAuthOuvert]);

  const reinitialiserMessages = () => {
    setErreur(null);
    setInfo(null);
  };

  const ouvrirModalAuth = (modeInitial: ModeAuth = 'connexion') => {
    setMode(modeInitial);
    reinitialiserMessages();
    setModalAuthOuvert(true);
  };

  const soumettre = async (evenement: FormEvent<HTMLFormElement>) => {
    evenement.preventDefault();
    reinitialiserMessages();

    if (!email.trim() || !password) {
      setErreur('Renseignez votre adresse e-mail et votre mot de passe.');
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
        setErreur("Un numéro de licence / d'habilitation est obligatoire pour un Armurier.");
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
        toastError(
          resultat.erreur,
          mode === 'connexion' ? 'Connexion refusée' : 'Inscription refusée',
        );
        return;
      }

      if (resultat.info) {
        setInfo(resultat.info);
        toastWarning(resultat.info, 'Confirmation requise');
        setPassword('');
        return;
      }

      toastSuccess(
        mode === 'connexion'
          ? 'Bienvenue sur votre espace 3D weapons.'
          : 'Compte créé et connecté avec succès.',
        'Connexion établie',
      );
      setPassword('');
      setModalAuthOuvert(false);
    } finally {
      setEnCours(false);
    }
  };

  const lancerDeconnexion = async () => {
    setEnCours(true);
    try {
      await deconnecter();
      toastSuccess('Vous avez été déconnecté.', 'Session fermée');
      setMenuProfilOuvert(false);
    } finally {
      setEnCours(false);
    }
  };

  const libelleRole =
    utilisateur?.role === 'ARMORER' ? 'Armurier professionnel' : 'Acheteur agréé';

  const classeChamp =
    'w-full rounded-lg border border-border-subtle bg-paper px-3 py-2 text-sm text-ink outline-none transition-colors placeholder:text-ink/35 focus:border-accent dark:border-[#27272A] dark:bg-[#09090B]';

  return (
    <>
      <div ref={conteneurProfil} className="relative">
        {utilisateur ? (
          <button
            type="button"
            onClick={() => setMenuProfilOuvert((o) => !o)}
            aria-expanded={menuProfilOuvert}
            className="flex items-center gap-2.5 rounded-lg border border-border-subtle px-3 py-1.5 text-left transition-colors hover:border-accent dark:border-[#27272A]"
          >
            <IconeRole role={utilisateur.role} />
            <span className="hidden flex-col leading-tight sm:flex">
              <span className="text-xs font-semibold text-ink">{utilisateur.nom}</span>
              <span className="font-mono text-[10px] text-ink/60">
                {utilisateur.numeroLicence ?? libelleRole}
              </span>
            </span>
            <ChevronDown
              className={`size-3.5 text-ink/60 transition-transform ${menuProfilOuvert ? 'rotate-180' : ''}`}
              aria-hidden
            />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => ouvrirModalAuth('connexion')}
            className="inline-flex items-center gap-2 rounded-lg bg-accent px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-accent-dark"
          >
            <LogIn className="size-3.5" aria-hidden />
            Connexion
          </button>
        )}

        {/* Dropdown du profil connecté */}
        {utilisateur && menuProfilOuvert && (
          <div className="absolute right-0 z-50 mt-2 w-72 rounded-xl border border-border-subtle bg-paper p-4 shadow-lg dark:border-[#27272A] dark:bg-[#141416]">
            <div className="border-b border-border-subtle pb-3 dark:border-[#27272A]">
              <div className="flex items-center gap-2 text-sm font-semibold text-ink">
                <IconeRole role={utilisateur.role} />
                <span>{utilisateur.nom}</span>
              </div>
              <p className="mt-1 text-xs text-ink/60">{utilisateur.email}</p>
              <p className="mt-2 font-mono text-[11px] text-ink/75">Profil : {libelleRole}</p>
              <p className="font-mono text-[11px] text-ink/75">
                Licence : {utilisateur.numeroLicence ?? 'Non renseignée'}
              </p>
            </div>

            <button
              type="button"
              disabled={enCours}
              onClick={() => void lancerDeconnexion()}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-border-subtle px-3 py-2 text-xs font-semibold text-ink transition-colors hover:border-red-600 hover:text-red-600 disabled:opacity-50 dark:border-[#27272A]"
            >
              <LogOut className="size-3.5" aria-hidden />
              Se déconnecter
            </button>
          </div>
        )}
      </div>

      {/* Modal centré épuré — Accès Espace 3D weapons */}
      {modalAuthOuvert && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="titre-modal-auth"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalAuthOuvert(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
        >
          <div className="relative w-full max-w-md rounded-2xl border border-border-subtle bg-paper p-7 shadow-2xl sm:p-8 dark:border-[#27272A] dark:bg-[#141416]">
            <button
              type="button"
              onClick={() => setModalAuthOuvert(false)}
              aria-label="Fermer la fenêtre d'authentification"
              className="absolute right-4 top-4 rounded-lg p-1.5 text-ink/50 transition-colors hover:bg-surface hover:text-ink"
            >
              <X className="size-4" aria-hidden />
            </button>

            {/* En-tête centré avec cube 3D orange */}
            <div className="flex flex-col items-center text-center">
              <div className="flex size-11 items-center justify-center rounded-xl border border-accent/25 bg-accent/10">
                <Box className="size-6 text-accent" strokeWidth={1.8} aria-hidden />
              </div>
              <h2
                id="titre-modal-auth"
                className="mt-4 font-serif text-2xl font-bold tracking-tight text-ink"
              >
                Accès Espace 3D weapons
              </h2>
              <p className="mt-1 text-xs text-ink/60">
                {mode === 'connexion'
                  ? 'Connectez-vous pour gérer vos devis ou votre catalogue.'
                  : 'Créez votre compte agréé en quelques secondes.'}
              </p>
            </div>

            <form onSubmit={(e) => void soumettre(e)} className="mt-6 space-y-4">
              {mode === 'inscription' && (
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-ink/80">
                    Nom complet *
                  </label>
                  <input
                    type="text"
                    required
                    value={nom}
                    onChange={(e) => setNom(e.target.value)}
                    placeholder="Ex. Jean-Marc Mbarga"
                    className={classeChamp}
                  />
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-medium text-ink/80">
                  Adresse e-mail *
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nom@domaine.com"
                  className={classeChamp}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-ink/80">
                  Mot de passe *
                </label>
                <div className="relative">
                  <input
                    type={afficherMotDePasse ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="6 caractères minimum"
                    className={`${classeChamp} pr-10`}
                  />
                  <button
                    type="button"
                    onClick={() => setAfficherMotDePasse((v) => !v)}
                    aria-label={
                      afficherMotDePasse ? 'Masquer le mot de passe' : 'Afficher le mot de passe'
                    }
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-ink/45 transition-colors hover:text-ink"
                  >
                    {afficherMotDePasse ? (
                      <EyeOff className="size-4" aria-hidden />
                    ) : (
                      <Eye className="size-4" aria-hidden />
                    )}
                  </button>
                </div>
              </div>

              {mode === 'inscription' && (
                <>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-ink/80">
                      Profil utilisateur *
                    </label>
                    <select
                      value={role}
                      onChange={(e) => setRole(e.target.value as UserRole)}
                      className={classeChamp}
                    >
                      <option value="BUYER">Acheteur agréé / Civil ou Militaire</option>
                      <option value="ARMORER">Armurier professionnel</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-ink/80">
                      Numéro de licence {role === 'ARMORER' ? '*' : '(requis pour devis)'}
                    </label>
                    <input
                      type="text"
                      required={role === 'ARMORER'}
                      value={numeroLicence}
                      onChange={(e) => setNumeroLicence(e.target.value)}
                      placeholder={
                        role === 'ARMORER' ? 'Ex. ARM-CM-2026-001' : 'Ex. LIC-CM-2026-042'
                      }
                      className={`${classeChamp} font-mono`}
                    />
                  </div>
                </>
              )}

              {erreur && (
                <p
                  role="alert"
                  className="rounded-lg border border-red-600/30 bg-red-50 px-3 py-2 text-xs text-red-700 dark:bg-red-950/40 dark:text-red-300"
                >
                  {erreur}
                </p>
              )}

              {info && (
                <p
                  role="status"
                  className="rounded-lg border border-emerald-600/30 bg-emerald-50 px-3 py-2 text-xs text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                >
                  {info}
                </p>
              )}

              <button
                type="submit"
                disabled={enCours}
                className="w-full rounded-lg bg-accent py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-dark disabled:opacity-50"
              >
                {enCours
                  ? 'Patientez…'
                  : mode === 'connexion'
                    ? 'Se connecter'
                    : 'Créer mon compte'}
              </button>
            </form>

            <div className="mt-5 text-center text-xs text-ink/65">
              {mode === 'connexion' ? (
                <button
                  type="button"
                  onClick={() => {
                    setMode('inscription');
                    reinitialiserMessages();
                  }}
                  className="transition-colors hover:text-accent"
                >
                  Pas encore de compte ? <span className="font-semibold text-ink">Créer un compte</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMode('connexion');
                    reinitialiserMessages();
                  }}
                  className="transition-colors hover:text-accent"
                >
                  Déjà un compte ? <span className="font-semibold text-ink">Se connecter</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
