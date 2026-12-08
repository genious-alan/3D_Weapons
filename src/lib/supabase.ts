import { createClient } from '@supabase/supabase-js';

/* ---------------------------------------------------------------
   Client Supabase unique pour toute l'application.
   Les variables doivent être définies dans .env à la racine.
   --------------------------------------------------------------- */

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Variables Supabase manquantes : vérifiez VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY dans .env à la racine du projet.',
  );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
