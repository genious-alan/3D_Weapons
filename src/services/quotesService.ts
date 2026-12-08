import { supabase } from '../lib/supabase';
import type { CartItem, Quote, User } from '../types/domain';

/* ---------------------------------------------------------------
   Service Devis (table `quotes`).
   --------------------------------------------------------------- */

interface QuoteRow {
  id: string;
  numero_devis: string;
  date: string;
  user_id: string;
  client_snapshot: User;
  items: CartItem[];
  total_fixe: number;
  contient_sur_devis: boolean;
}

export interface CreateQuoteParams {
  numeroDevis: string;
  client: User;
  items: CartItem[];
  totalFixe: number;
  contientSurDevis: boolean;
}

function mapQuoteRow(row: QuoteRow): Quote {
  return {
    id: row.id,
    numeroDevis: row.numero_devis,
    date: row.date,
    client: row.client_snapshot,
    items: row.items,
    totalFixe: row.total_fixe,
    contientSurDevis: row.contient_sur_devis,
  };
}

/** Charge les devis accessibles à l'utilisateur connecté (filtrés par RLS). */
export async function fetchQuotes(): Promise<Quote[]> {
  const { data, error } = await supabase
    .from('quotes')
    .select('*')
    .order('date', { ascending: false });

  if (error) throw new Error(error.message);
  return ((data ?? []) as QuoteRow[]).map(mapQuoteRow);
}

/** Enregistre un nouveau devis en base et le retourne. */
export async function createQuote(params: CreateQuoteParams): Promise<Quote> {
  const { data, error } = await supabase
    .from('quotes')
    .insert({
      numero_devis: params.numeroDevis,
      user_id: params.client.id,
      client_snapshot: params.client,
      items: params.items,
      total_fixe: params.totalFixe,
      contient_sur_devis: params.contientSurDevis,
    })
    .select('*')
    .single<QuoteRow>();

  if (error) throw new Error(error.message);
  return mapQuoteRow(data);
}
