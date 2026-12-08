# Guide d'installation & de configuration — 3D Weapons

Ce guide détaille l'installation locale, la configuration du backend **Supabase** (PostgreSQL, Auth et Storage `.glb`) ainsi que la compilation de production de l'application **3D Weapons**.

---

## Étape 1 — Vérification de l'environnement local

Avant de commencer, vérifiez les prérequis suivants dans votre terminal :

```bash
node -v   # Attendu : v20.x.x ou supérieur
npm -v    # Attendu : 10.x.x ou supérieur
git -v    # Attendu : git version 2.x.x
```

### Support WebGL 2.0
L'explorateur 3D repose sur **Three.js** et **WebGL 2.0**. Assurez-vous d'utiliser un navigateur à jour (Chrome, Firefox, Edge ou Safari) avec l'accélération matérielle activée.  
*Vérification rapide :* ouvrez `https://get.webgl.org/webgl2/` — un cube animé doit s'afficher.

---

## Étape 2 — Clonage du dépôt et installation des dépendances

```bash
# Cloner le dépôt
git clone https://github.com/<votre-organisation>/3D_Weapons.git
cd 3D_Weapons

# Installer toutes les dépendances npm
npm install
```

**Vérification attendue :** le dossier `node_modules/` est créé sans erreur critique (`0 vulnerabilities` ou uniquement des avertissements mineurs de dépendances de développement).

---

## Étape 3 — Configuration de la base de données et du stockage 3D (Supabase)

### 3.1 Créer le projet Supabase
1. Créez un compte ou connectez-vous sur [supabase.com](https://supabase.com).
2. Cliquez sur **New project**, choisissez un nom (ex. `3d-weapons`) et une région proche.
3. Une fois le projet prêt, récupérez dans **Project Settings → API** :
   - **Project URL** (`https://<votre-projet>.supabase.co`)
   - **anon public key** (`<votre-cle-publique-anon>`)

### 3.2 Initialiser le schéma SQL (`profiles`, `weapons`, `weapon_parts`, `quotes`)
Dans le dashboard Supabase, ouvrez **SQL Editor → New query** et exécutez le script suivant :

```sql
-- 1. Table profiles (liée à Supabase Auth)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nom text not null,
  email text not null,
  role text not null default 'BUYER' check (role in ('BUYER', 'ARMORER')),
  numero_licence text,
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, nom, email, role, numero_licence)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'nom', split_part(new.email, '@', 1)),
    new.email,
    coalesce(new.raw_user_meta_data->>'role', 'BUYER'),
    nullif(trim(coalesce(new.raw_user_meta_data->>'numero_licence', '')), '')
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.is_armorer()
returns boolean
language sql
stable
security definer set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid()
      and role = 'ARMORER'
      and numero_licence is not null
      and trim(numero_licence) <> ''
  );
$$;

-- 2. Table weapons
create table if not exists public.weapons (
  id uuid primary key default gen_random_uuid(),
  reference text unique not null,
  nom text not null,
  categorie text not null check (categorie in ('Civil', 'Militaire')),
  statut text not null check (statut in ('Disponible', 'Sur devis')),
  prix_base integer not null default 0 check (prix_base >= 0),
  description text not null default '',
  model_url text,
  visible boolean not null default true,
  created_at timestamptz not null default now()
);

-- 3. Table weapon_parts
create table if not exists public.weapon_parts (
  id uuid primary key default gen_random_uuid(),
  weapon_id uuid not null references public.weapons(id) on delete cascade,
  nom_piece text not null,
  mesh_name text not null,
  role_description text not null default '',
  remplacable boolean not null default true,
  prix_unitaire integer not null default 0 check (prix_unitaire >= 0),
  position_explode double precision[] not null default '{0,0,0}'
    check (array_length(position_explode, 1) = 3),
  ordre integer not null default 0
);

create index if not exists idx_weapon_parts_weapon_id
  on public.weapon_parts(weapon_id, ordre);

-- 4. Table quotes
create table if not exists public.quotes (
  id uuid primary key default gen_random_uuid(),
  numero_devis text unique not null,
  date timestamptz not null default now(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  client_snapshot jsonb not null,
  items jsonb not null,
  total_fixe integer not null default 0,
  contient_sur_devis boolean not null default false
);

-- 5. Privilèges SQL & Row Level Security (RLS)
grant usage on schema public to anon, authenticated;
grant select, insert, update on table public.profiles to authenticated;
grant select on table public.weapons to anon, authenticated;
grant insert, update, delete on table public.weapons to authenticated;
grant select on table public.weapon_parts to anon, authenticated;
grant insert, update, delete on table public.weapon_parts to authenticated;
grant select, insert on table public.quotes to authenticated;
grant execute on function public.is_armorer() to anon, authenticated;

alter table public.profiles enable row level security;
alter table public.weapons enable row level security;
alter table public.weapon_parts enable row level security;
alter table public.quotes enable row level security;

create policy "profiles_select_own_or_armorer" on public.profiles
  for select using (auth.uid() = id or public.is_armorer());
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id);

create policy "weapons_select_all" on public.weapons
  for select using (true);
create policy "weapons_write_armorer" on public.weapons
  for all using (public.is_armorer()) with check (public.is_armorer());

create policy "weapon_parts_select_all" on public.weapon_parts
  for select using (true);
create policy "weapon_parts_write_armorer" on public.weapon_parts
  for all using (public.is_armorer()) with check (public.is_armorer());

create policy "quotes_select_own_or_armorer" on public.quotes
  for select using (auth.uid() = user_id or public.is_armorer());
create policy "quotes_insert_own" on public.quotes
  for insert with check (auth.uid() = user_id);
```

**Vérification attendue :** dans **Table Editor**, les 4 tables (`profiles`, `weapons`, `weapon_parts`, `quotes`) apparaissent avec le badge **RLS enabled**.

### 3.3 Créer le bucket Storage public `weapon-models`
Exécutez ce bloc dans le **SQL Editor** (ou créez le bucket depuis **Storage → New bucket**) :

```sql
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('weapon-models', 'weapon-models', true, 52428800, null)
on conflict (id) do update
set public = true,
    file_size_limit = 52428800,
    allowed_mime_types = null;

create policy "weapon_models_armorer_select" on storage.objects
  for select to authenticated
  using (bucket_id = 'weapon-models' and public.is_armorer());

create policy "weapon_models_armorer_insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'weapon-models' and public.is_armorer());

create policy "weapon_models_armorer_update" on storage.objects
  for update to authenticated
  using (bucket_id = 'weapon-models' and public.is_armorer());

create policy "weapon_models_armorer_delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'weapon-models' and public.is_armorer());
```

*(Note : en développement local, vous pouvez désactiver **Confirm email** dans **Authentication → Sign In / Providers → Email** afin de tester l'inscription immédiatement.)*

### 3.4 Configurer le fichier `.env`
Copiez le modèle `.env.example` à la **racine du projet** :

```bash
cp .env.example .env
```

Renseignez ensuite vos propres valeurs (ne commitez jamais `.env`, il est ignoré par `.gitignore`) :

```env
VITE_SUPABASE_URL=https://<votre-projet>.supabase.co
VITE_SUPABASE_ANON_KEY=<votre-cle-publique-anon>
```

---

## Étape 4 — Démarrage en mode développement

```bash
npm run dev
```

Ouvrez **`http://localhost:5173`** dans votre navigateur.

### Vérifications attendues
1. **Catalogue & Auth** : la page d'accueil charge le Hero 3D et le catalogue ; la création d'un compte depuis le bouton **Connexion** enregistre le profil dans `profiles`.
2. **Persistance locale (`localStorage`)** : les articles ajoutés au panier (`3d-weapons:panier:v1`) et le thème Jour/Nuit (`3d-weapons:theme:v1`) sont conservés après rechargement (`F5`).
3. **Mode procédural 3D de secours** : ouvrez une arme ne disposant pas encore de fichier `.glb` — le visualiseur bascule automatiquement sur le rendu 3D procédural (`ProceduralWeapon`) avec animation d'éclatement fonctionnelle.

---

## Étape 5 — Compilation de production

```bash
# Vérification TypeScript stricte + bundle optimisé dans dist/
npm run build

# Prévisualisation locale du build de production
npm run preview
```

**Vérification attendue :** `tsc -b && vite build` se termine avec le code de sortie `0` et génère le dossier `dist/`.

---

## Dépannage courant

| Symptôme | Cause probable | Solution |
| --- | --- | --- |
| `Port 5173 is in use` | Un autre serveur Vite ou service occupe déjà le port `5173`. | Lancez `npm run dev -- --port 5174` ou arrêtez le processus existant. |
| `Variables Supabase manquantes` au démarrage | Le fichier `.env` est absent, mal nommé ou placé dans `src/` au lieu de la racine. | Vérifiez que `.env` est à la **racine** (`3D_Weapons/.env`), contient `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY`, puis redémarrez `npm run dev`. |
| `permission denied for table profiles` | Privilèges `GRANT` manquants pour les rôles `anon` / `authenticated`. | Exécutez la section `5. Privilèges SQL` de l'Étape 3.2 dans le SQL Editor. |
| Erreur HTTP `400` lors de l'upload `.glb` | Bucket `weapon-models` absent, restriction MIME trop stricte ou fichier > 50 Mo. | Exécutez le script de l'Étape 3.3 et vérifiez que le compte connecté possède le rôle `ARMORER` + un `numero_licence`. |
| Modèle `.glb` gris/sans texture ou warning Draco | Extension ancienne (`KHR_materials_pbrSpecularGlossiness`) ou `.glb` trop lourd. | Ré-exportez le modèle depuis Blender en **glTF 2.0 Binary (`.glb`)** avec matériaux **Principled BSDF** et compression **Draco** + textures **WebP/JPEG**. |
