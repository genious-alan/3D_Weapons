import { supabase } from '../lib/supabase';
import type { NewWeapon, WeaponUpdate } from '../context/useApp';
import type { Vector3Tuple, Weapon, WeaponCategory, WeaponPart, WeaponStatus } from '../types/domain';

/* ---------------------------------------------------------------
   Service Catalogue (tables `weapons`, `weapon_parts` + bucket `weapon-models`).
   --------------------------------------------------------------- */

const BUCKET_MODELS = 'weapon-models';

interface WeaponPartRow {
  id: string;
  weapon_id: string;
  nom_piece: string;
  mesh_name: string;
  role_description: string;
  remplacable: boolean;
  prix_unitaire: number;
  position_explode: number[];
  ordre: number;
}

interface WeaponRow {
  id: string;
  reference: string;
  nom: string;
  categorie: WeaponCategory;
  statut: WeaponStatus;
  prix_base: number;
  description: string;
  model_url: string | null;
  visible?: boolean;
  weapon_parts?: WeaponPartRow[];
}

function toVector3Tuple(arr: number[]): Vector3Tuple {
  return [arr[0] ?? 0, arr[1] ?? 0, arr[2] ?? 0];
}

function mapPartRow(row: WeaponPartRow): WeaponPart {
  return {
    id: row.id,
    nomPiece: row.nom_piece,
    meshName: row.mesh_name,
    roleDescription: row.role_description,
    remplacable: row.remplacable,
    prixUnitaire: row.prix_unitaire,
    positionExplode: toVector3Tuple(row.position_explode),
  };
}

function mapWeaponRow(row: WeaponRow): Weapon {
  const parts = [...(row.weapon_parts ?? [])]
    .sort((a, b) => a.ordre - b.ordre)
    .map(mapPartRow);

  return {
    id: row.id,
    reference: row.reference,
    nom: row.nom,
    categorie: row.categorie,
    statut: row.statut,
    prixBase: row.prix_base,
    description: row.description,
    modelUrl: row.model_url ?? undefined,
    visible: row.visible ?? true,
    pieces: parts,
  };
}

function buildPartRows(weaponId: string, pieces: WeaponPart[]) {
  return pieces.map((p, index) => ({
    weapon_id: weaponId,
    nom_piece: p.nomPiece,
    mesh_name: p.meshName,
    role_description: p.roleDescription,
    remplacable: p.remplacable,
    prix_unitaire: p.prixUnitaire,
    position_explode: p.positionExplode,
    ordre: index + 1,
  }));
}

/** Charge toutes les armes avec leurs pièces triées par ordre de démontage. */
export async function fetchWeapons(): Promise<Weapon[]> {
  const { data, error } = await supabase
    .from('weapons')
    .select('*, weapon_parts(*)')
    .order('created_at', { ascending: true });

  if (error) throw new Error(error.message);
  return ((data ?? []) as WeaponRow[]).map(mapWeaponRow);
}

/** Charge une arme par son identifiant. */
async function fetchWeaponById(id: string): Promise<Weapon> {
  const { data, error } = await supabase
    .from('weapons')
    .select('*, weapon_parts(*)')
    .eq('id', id)
    .single<WeaponRow>();

  if (error) throw new Error(error.message);
  return mapWeaponRow(data);
}

function estErreurColonneVisible(message: string): boolean {
  const m = message.toLowerCase();
  return m.includes('visible') && (m.includes('schema cache') || m.includes('column'));
}

/** Crée une arme et ses pièces associées (réservé aux armuriers habilités via RLS). */
export async function createWeapon(arme: NewWeapon): Promise<Weapon> {
  const basePayload = {
    reference: arme.reference,
    nom: arme.nom,
    categorie: arme.categorie,
    statut: arme.statut,
    prix_base: arme.prixBase,
    description: arme.description,
    model_url: arme.modelUrl ?? null,
  };

  let { data, error } = await supabase
    .from('weapons')
    .insert({ ...basePayload, visible: arme.visible ?? true })
    .select('id')
    .single<{ id: string }>();

  // Repli si la colonne `visible` n'a pas encore été ajoutée dans Supabase.
  if (error && estErreurColonneVisible(error.message)) {
    const retry = await supabase
      .from('weapons')
      .insert(basePayload)
      .select('id')
      .single<{ id: string }>();
    data = retry.data;
    error = retry.error;
  }

  if (error || !data) throw new Error(error?.message ?? "Impossible de créer l'arme.");

  if (arme.pieces.length > 0) {
    const { error: partsError } = await supabase
      .from('weapon_parts')
      .insert(buildPartRows(data.id, arme.pieces));

    if (partsError) throw new Error(partsError.message);
  }

  return fetchWeaponById(data.id);
}

/** Met à jour une arme et, si fournies, remplace ses pièces. */
export async function updateWeapon(id: string, modifications: WeaponUpdate): Promise<Weapon> {
  const payload: Record<string, unknown> = {};
  if (modifications.reference !== undefined) payload.reference = modifications.reference;
  if (modifications.nom !== undefined) payload.nom = modifications.nom;
  if (modifications.categorie !== undefined) payload.categorie = modifications.categorie;
  if (modifications.statut !== undefined) payload.statut = modifications.statut;
  if (modifications.prixBase !== undefined) payload.prix_base = modifications.prixBase;
  if (modifications.description !== undefined) payload.description = modifications.description;
  if (modifications.modelUrl !== undefined) payload.model_url = modifications.modelUrl || null;
  if (modifications.visible !== undefined) payload.visible = modifications.visible;

  if (Object.keys(payload).length > 0) {
    let { error } = await supabase.from('weapons').update(payload).eq('id', id);

    if (error && estErreurColonneVisible(error.message)) {
      const { visible: _ignore, ...sansVisible } = payload;
      void _ignore;
      if (Object.keys(sansVisible).length === 0) {
        throw new Error(
          "Colonne « visible » absente dans Supabase : exécutez la migration SQL puis « notify pgrst, 'reload schema'; ».",
        );
      }
      const retry = await supabase.from('weapons').update(sansVisible).eq('id', id);
      error = retry.error;
    }

    if (error) throw new Error(error.message);
  }

  if (modifications.pieces !== undefined) {
    const { error: deleteError } = await supabase
      .from('weapon_parts')
      .delete()
      .eq('weapon_id', id);
    if (deleteError) throw new Error(deleteError.message);

    if (modifications.pieces.length > 0) {
      const { error: insertError } = await supabase
        .from('weapon_parts')
        .insert(buildPartRows(id, modifications.pieces));
      if (insertError) throw new Error(insertError.message);
    }
  }

  return fetchWeaponById(id);
}

/** Supprime une arme (les pièces liées sont supprimées en cascade). */
export async function deleteWeapon(id: string): Promise<void> {
  const { error } = await supabase.from('weapons').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

/** Upload un fichier .glb dans le bucket public `weapon-models` et retourne son URL publique. */
export async function uploadWeaponModel(file: File, reference: string): Promise<string> {
  if (!file.name.toLowerCase().endsWith('.glb')) {
    throw new Error('Seuls les fichiers 3D au format .glb sont acceptés.');
  }

  const safeRef = reference.toLowerCase().replace(/[^a-z0-9-_]/g, '-');
  const filePath = `${safeRef}-${Date.now()}.glb`;

  const { error } = await supabase.storage.from(BUCKET_MODELS).upload(filePath, file, {
    contentType: 'model/gltf-binary',
    upsert: true,
  });

  if (error) throw new Error(error.message);

  const { data } = supabase.storage.from(BUCKET_MODELS).getPublicUrl(filePath);
  return data.publicUrl;
}
