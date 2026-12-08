import { supabase } from '../lib/supabase';
import type { User, UserRole } from '../types/domain';

/* ---------------------------------------------------------------
   Service d'authentification et de profils (Supabase Auth + profiles).
   --------------------------------------------------------------- */

interface ProfileRow {
  id: string;
  nom: string;
  email: string;
  role: UserRole;
  numero_licence: string | null;
}

export interface SignUpParams {
  email: string;
  password: string;
  nom: string;
  role: UserRole;
  numeroLicence?: string;
}

export interface SignUpResult {
  user: User | null;
  emailConfirmationRequired: boolean;
}

function mapProfileRow(row: ProfileRow): User {
  return {
    id: row.id,
    nom: row.nom,
    email: row.email,
    role: row.role,
    numeroLicence: row.numero_licence ?? undefined,
  };
}

/** Récupère le profil métier associé à un identifiant Auth. */
export async function getProfile(userId: string): Promise<User | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, nom, email, role, numero_licence')
    .eq('id', userId)
    .maybeSingle<ProfileRow>();

  if (error) throw new Error(error.message);
  return data ? mapProfileRow(data) : null;
}

/** Retourne l'utilisateur connecté s'il existe une session active. */
export async function getCurrentUser(): Promise<User | null> {
  const { data, error } = await supabase.auth.getSession();
  if (error) throw new Error(error.message);
  if (!data.session?.user) return null;
  return getProfile(data.session.user.id);
}

/** Connexion par email et mot de passe. */
export async function signIn(email: string, password: string): Promise<User> {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw new Error(error.message);

  const profile = await getProfile(data.user.id);
  if (!profile) {
    throw new Error('Profil utilisateur introuvable dans la table profiles.');
  }
  return profile;
}

/** Inscription (le trigger SQL crée automatiquement la ligne dans `profiles`). */
export async function signUp(params: SignUpParams): Promise<SignUpResult> {
  const { data, error } = await supabase.auth.signUp({
    email: params.email,
    password: params.password,
    options: {
      data: {
        nom: params.nom.trim(),
        role: params.role,
        numero_licence: params.numeroLicence?.trim() || null,
      },
    },
  });

  if (error) throw new Error(error.message);
  if (!data.user) {
    throw new Error('Inscription échouée : aucun utilisateur retourné.');
  }

  // Si la confirmation d'email est activée sur Supabase, la session est nulle.
  if (!data.session) {
    return { user: null, emailConfirmationRequired: true };
  }

  const profile = await getProfile(data.user.id);
  return { user: profile, emailConfirmationRequired: false };
}

/** Déconnexion de la session courante. */
export async function signOut(): Promise<void> {
  const { error } = await supabase.auth.signOut();
  if (error) throw new Error(error.message);
}
