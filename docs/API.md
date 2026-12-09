# Documentation API & Contrats de données — 3D Weapons

Ce document décrit l'architecture d'accès aux données, les modèles métier, les endpoints REST/Storage Supabase, les méthodes du store `AppContext` ainsi qu'une spécification **OpenAPI 3.0.3** importable dans Swagger UI ou Postman.

---

## 1. Vue d'ensemble de l'architecture d'accès aux données

L'accès aux données repose sur une séparation stricte en **3 couches** :

```text
Composants React (Pages / UI)
        │  consomment uniquement useApp()
        ▼
Store métier (src/context/AppContext.tsx & useApp.ts)
        │  contrôles RBAC, validation licence, état global, panier localStorage
        ▼
Couche Services (src/services/authService.ts, weaponsService.ts, quotesService.ts)
        │  mapping snake_case SQL ↔ camelCase TypeScript
        ▼
Client Supabase unique (src/lib/supabase.ts)
        ├── PostgREST  (/rest/v1/*)     → PostgreSQL + Row Level Security (RLS)
        ├── Auth       (/auth/v1/*)     → JWT Bearer + trigger profiles
        └── Storage    (/storage/v1/*)  → Bucket public weapon-models (.glb)
```

### Matrice de contrôle d'accès (RBAC & RLS)

| Ressource / Action | Visiteur (`anon`) | Acheteur (`BUYER`) | Armurier habilité (`ARMORER` + `numero_licence`) |
| --- | :---: | :---: | :---: |
| Lecture catalogue (`weapons`, `weapon_parts`) | Oui | Oui | Oui |
| Création / Édition / Suppression arme & pièces | Non | Non | Oui |
| Upload / Suppression `.glb` (`weapon-models`) | Non | Non | Oui |
| Lecture fichiers `.glb` (URL publique) | Oui | Oui | Oui |
| Lecture / Création devis (`quotes`) | Non | Ses propres devis (avec licence) | Tous les devis (avec licence) |
| Lecture / MAJ profil (`profiles`) | Non | Son propre profil | Tous les profils en lecture |

---

## 2. Modèles de données

### 2.1 Interfaces TypeScript (`src/types/domain.ts`)

```ts
export type UserRole = 'BUYER' | 'ARMORER';
export type WeaponCategory = 'Civil' | 'Militaire';
export type WeaponStatus = 'Disponible' | 'Sur devis';
export type Vector3Tuple = [number, number, number];

export interface User {
  id: string;
  nom: string;
  email: string;
  role: UserRole;
  numeroLicence?: string;
}

export interface WeaponPart {
  id: string;
  nomPiece: string;
  meshName: string;
  roleDescription: string;
  remplacable: boolean;
  prixUnitaire: number;
  positionExplode: Vector3Tuple;
}

export interface Weapon {
  id: string;
  reference: string;
  nom: string;
  categorie: WeaponCategory;
  statut: WeaponStatus;
  prixBase: number;
  description: string;
  modelUrl?: string;
  visible?: boolean;
  pieces: WeaponPart[];
}

export interface CartItem {
  id: string;
  weaponId: string;
  partId?: string;
  nom: string;
  reference: string;
  quantite: number;
  prixUnitaire: number;
  surDevis: boolean;
}

export interface Quote {
  id: string;
  numeroDevis: string;
  date: string;
  client: User;
  items: CartItem[];
  totalFixe: number;
  contientSurDevis: boolean;
}
```

### 2.2 Exemples JSON des entités

```json
{
  "user": {
    "id": "11111111-2222-3333-4444-555555555555",
    "nom": "Claire Ndiaye",
    "email": "acheteur@exemple.cm",
    "role": "BUYER",
    "numeroLicence": "LIC-CM-2026-042"
  },
  "weapon": {
    "id": "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee",
    "reference": "PR-308",
    "nom": "Fusil de précision PR-308",
    "categorie": "Civil",
    "statut": "Disponible",
    "prixBase": 1850000,
    "description": "Carabine à verrou en calibre .308 Winchester.",
    "modelUrl": "https://<votre-projet>.supabase.co/storage/v1/object/public/weapon-models/pr-308.glb",
    "visible": true,
    "pieces": [
      {
        "id": "99999999-8888-7777-6666-555555555555",
        "nomPiece": "Canon lourd 24\"",
        "meshName": "canon",
        "roleDescription": "Guide le projectile et lui imprime sa rotation.",
        "remplacable": true,
        "prixUnitaire": 420000,
        "positionExplode": [1.6, 0, 0]
      }
    ]
  }
}
```

---

## 3. Endpoints REST & Storage Supabase

Tous les appels vers `https://<votre-projet>.supabase.co` incluent l'en-tête `apikey: <VITE_SUPABASE_ANON_KEY>` et, pour les requêtes authentifiées, `Authorization: Bearer <jwt_access_token>`.

### 3.1 Catalogue d'armes (`/rest/v1/weapons`)

#### `GET /rest/v1/weapons?select=*,weapon_parts(*)&order=created_at.asc`
- **Contrôle d'accès :** Public (`anon` ou `authenticated`).
- **Réponse `200 OK` :**
```json
[
  {
    "id": "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee",
    "reference": "PR-308",
    "nom": "Fusil de précision PR-308",
    "categorie": "Civil",
    "statut": "Disponible",
    "prix_base": 1850000,
    "description": "Carabine à verrou calibre .308 Winchester.",
    "model_url": null,
    "visible": true,
    "weapon_parts": [
      {
        "id": "99999999-8888-7777-6666-555555555555",
        "weapon_id": "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee",
        "nom_piece": "Canon lourd 24\"",
        "mesh_name": "canon",
        "role_description": "Guide le projectile.",
        "remplacable": true,
        "prix_unitaire": 420000,
        "position_explode": [1.6, 0, 0],
        "ordre": 1
      }
    ]
  }
]
```

#### `POST /rest/v1/weapons`
- **Contrôle d'accès :** `ARMORER` avec `numero_licence` non vide (`public.is_armorer()`).
- **Requête JSON :**
```json
{
  "reference": "M24-PRO",
  "nom": "Carabine M24 Pro",
  "categorie": "Civil",
  "statut": "Disponible",
  "prix_base": 2100000,
  "description": "Carabine de précision à canon flottant.",
  "model_url": "https://<votre-projet>.supabase.co/storage/v1/object/public/weapon-models/m24-pro.glb",
  "visible": true
}
```
- **Réponse `201 Created` :** objet créé avec son `id` UUID.
- **Erreurs :** `400` (contrainte `CHECK` invalide), `401` (non authentifié), `403` (RLS refusée — rôle non `ARMORER`), `409` (doublon sur `reference` unique).

#### `PATCH /rest/v1/weapons?id=eq.{id}` & `DELETE /rest/v1/weapons?id=eq.{id}`
- **Contrôle d'accès :** `ARMORER` habilité.
- **Usage :** mise à jour partielle (`statut`, `visible`, `prix_base`, `model_url`...) ou suppression en cascade des pièces associées.
- **Erreurs :** `401`, `403`, `404` (identifiant inexistant), `409` (référence déjà utilisée).

---

### 3.2 Pièces détachées (`/rest/v1/weapon_parts`)

#### `POST /rest/v1/weapon_parts`
- **Contrôle d'accès :** `ARMORER` habilité.
- **Requête JSON :**
```json
[
  {
    "weapon_id": "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee",
    "nom_piece": "Culasse à verrou",
    "mesh_name": "culasse",
    "role_description": "Assure le verrouillage et l'extraction.",
    "remplacable": true,
    "prix_unitaire": 310000,
    "position_explode": [-0.4, 0.7, 0.6],
    "ordre": 2
  }
]
```
- **Réponse `201 Created`** · **Erreurs :** `400` (`position_explode` != 3 coordonnées), `401`, `403`.

---

### 3.3 Devis officiels (`/rest/v1/quotes`)

#### `GET /rest/v1/quotes?select=*&order=date.desc`
- **Contrôle d'accès :** `BUYER` (uniquement ses propres devis via `auth.uid() = user_id`) ou `ARMORER` (tous les devis).
- **Réponse `200 OK` :** tableau de devis triés du plus récent au plus ancien.

#### `POST /rest/v1/quotes`
- **Contrôle d'accès :** utilisateur authentifié (`auth.uid() = user_id`) disposant d'un `numeroLicence` valide (vérifié côté métier avant l'appel).
- **Requête JSON :**
```json
{
  "numero_devis": "DEV-2026-001",
  "user_id": "11111111-2222-3333-4444-555555555555",
  "client_snapshot": {
    "id": "11111111-2222-3333-4444-555555555555",
    "nom": "Claire Ndiaye",
    "email": "acheteur@exemple.cm",
    "role": "BUYER",
    "numeroLicence": "LIC-CM-2026-042"
  },
  "items": [
    {
      "id": "arme:aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee",
      "weaponId": "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee",
      "nom": "Fusil de précision PR-308",
      "reference": "PR-308",
      "quantite": 1,
      "prixUnitaire": 1850000,
      "surDevis": false
    }
  ],
  "total_fixe": 1850000,
  "contient_sur_devis": false
}
```
- **Réponse `201 Created`** · **Erreurs :** `400`, `401`, `403`, `409` (`numero_devis` déjà existant).

---

### 3.4 Stockage 3D (`/storage/v1/object/weapon-models`)

#### `POST /storage/v1/object/weapon-models/{nom-fichier}.glb`
- **Contrôle d'accès :** `ARMORER` habilité (`public.is_armorer()`).
- **En-têtes :** `Content-Type: model/gltf-binary`, `x-upsert: true`.
- **Corps :** binaire `.glb` (taille maximale `50 Mo`).
- **Réponse `200 OK` :**
```json
{
  "Key": "weapon-models/pr-308-1796724771742.glb"
}
```
- **Lecture publique :** `GET /storage/v1/object/public/weapon-models/{nom-fichier}.glb` (accessible sans jeton JWT par `GLTFLoader`).
- **Erreurs :** `400` (format non `.glb`, taille > 50 Mo ou policy Storage refusée), `401`, `403`, `404`.

---

## 4. Méthodes du store métier (`AppContext`)

| Méthode | Signature | Contrôle d'accès & Règles métier | Retour |
| --- | --- | --- | --- |
| `ajouterArme` | `(arme: NewWeapon) => Promise<ActionResult>` | Requiert `ARMORER` + `numeroLicence`. Vérifie l'unicité de `reference`. | `{ ok: true }` ou `{ ok: false, erreur }` |
| `modifierArme` | `(id: string, modifications: WeaponUpdate) => Promise<ActionResult>` | Requiert `ARMORER` + `numeroLicence`. Permet aussi le basculement `statut` et `visible`. | `{ ok: true }` ou `{ ok: false, erreur }` |
| `supprimerArme` | `(id: string) => Promise<ActionResult>` | Requiert `ARMORER` + `numeroLicence`. Nettoie les lignes liées dans le panier local. | `{ ok: true }` ou `{ ok: false, erreur }` |
| `televerserModele` | `(file: File, reference: string) => Promise<UploadResult>` | Requiert `ARMORER` + extension `.glb`. Upload vers `weapon-models`. | `{ ok: true, url }` ou `{ ok: false, erreur }` |
| `ajouterArmeAuPanier` | `(weapon: Weapon, quantite?: number) => ActionResult` | Requiert un utilisateur connecté (`quantite >= 1`). | `{ ok: true }` ou `{ ok: false, erreur }` |
| `ajouterPieceAuPanier` | `(weapon: Weapon, piece: WeaponPart, quantite?: number) => ActionResult` | Requiert un utilisateur connecté + `piece.remplacable === true`. | `{ ok: true }` ou `{ ok: false, erreur }` |
| `genererDevis` | `() => Promise<QuoteResult>` | Requiert un utilisateur connecté, `numeroLicence` non vide et panier non vide. | `{ ok: true, devis }` ou `{ ok: false, erreur }` |

---

## 5. Spécification OpenAPI 3.0.3 (Swagger UI / Postman)

```yaml
openapi: 3.0.3
info:
  title: 3D Weapons — API Supabase PostgREST & Storage
  version: 1.0.0
  description: Contrats REST et Storage utilisés par la plateforme 3D Weapons (ENSPD Groupe 207).
servers:
  - url: https://<votre-projet>.supabase.co
    description: Instance Supabase (remplacer par votre URL de projet)
components:
  securitySchemes:
    SupabaseApiKey:
      type: apiKey
      in: header
      name: apikey
    BearerAuth:
      type: http
      scheme: bearer
      bearerFormat: JWT
  schemas:
    WeaponPart:
      type: object
      required: [nom_piece, mesh_name, remplacable, prix_unitaire, position_explode]
      properties:
        id:
          type: string
          format: uuid
        weapon_id:
          type: string
          format: uuid
        nom_piece:
          type: string
          example: Canon lourd 24"
        mesh_name:
          type: string
          example: canon
        role_description:
          type: string
        remplacable:
          type: boolean
        prix_unitaire:
          type: integer
          minimum: 0
        position_explode:
          type: array
          minItems: 3
          maxItems: 3
          items:
            type: number
        ordre:
          type: integer
    Weapon:
      type: object
      required: [reference, nom, categorie, statut, prix_base]
      properties:
        id:
          type: string
          format: uuid
        reference:
          type: string
          example: PR-308
        nom:
          type: string
          example: Fusil de précision PR-308
        categorie:
          type: string
          enum: [Civil, Militaire]
        statut:
          type: string
          enum: [Disponible, Sur devis]
        prix_base:
          type: integer
          minimum: 0
        description:
          type: string
        model_url:
          type: string
          nullable: true
        visible:
          type: boolean
          default: true
        weapon_parts:
          type: array
          items:
            $ref: '#/components/schemas/WeaponPart'
    Quote:
      type: object
      required: [numero_devis, user_id, client_snapshot, items, total_fixe, contient_sur_devis]
      properties:
        id:
          type: string
          format: uuid
        numero_devis:
          type: string
          example: DEV-2026-001
        date:
          type: string
          format: date-time
        user_id:
          type: string
          format: uuid
        client_snapshot:
          type: object
        items:
          type: array
          items:
            type: object
        total_fixe:
          type: integer
          minimum: 0
        contient_sur_devis:
          type: boolean
security:
  - SupabaseApiKey: []
paths:
  /rest/v1/weapons:
    get:
      summary: Lister les armes et leurs pièces
      parameters:
        - name: select
          in: query
          schema:
            type: string
            default: "*,weapon_parts(*)"
      responses:
        '200':
          description: Liste des armes
          content:
            application/json:
              schema:
                type: array
                items:
                  $ref: '#/components/schemas/Weapon'
    post:
      summary: Créer une arme (Armurier habilité uniquement)
      security:
        - SupabaseApiKey: []
          BearerAuth: []
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/Weapon'
      responses:
        '201':
          description: Arme créée
        '401':
          description: Non authentifié
        '403':
          description: Rôle ARMORER requis (RLS)
        '409':
          description: Référence déjà existante
  /rest/v1/weapon_parts:
    post:
      summary: Insérer des pièces d'arme (Armurier habilité uniquement)
      security:
        - SupabaseApiKey: []
          BearerAuth: []
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: array
              items:
                $ref: '#/components/schemas/WeaponPart'
      responses:
        '201':
          description: Pièces enregistrées
        '400':
          description: Données invalides
        '403':
          description: Accès refusé (RLS)
  /rest/v1/quotes:
    get:
      summary: Lister les devis accessibles (filtrés par RLS)
      security:
        - SupabaseApiKey: []
          BearerAuth: []
      responses:
        '200':
          description: Liste des devis
          content:
            application/json:
              schema:
                type: array
                items:
                  $ref: '#/components/schemas/Quote'
        '401':
          description: Non authentifié
    post:
      summary: Enregistrer un devis officiel
      security:
        - SupabaseApiKey: []
          BearerAuth: []
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/Quote'
      responses:
        '201':
          description: Devis enregistré
        '400':
          description: Requête invalide
        '401':
          description: Non authentifié
        '409':
          description: Numéro de devis en doublon
  /storage/v1/object/weapon-models/{filename}:
    post:
      summary: Téléverser un fichier 3D .glb (Armurier habilité)
      security:
        - SupabaseApiKey: []
          BearerAuth: []
      parameters:
        - name: filename
          in: path
          required: true
          schema:
            type: string
            example: pr-308.glb
      requestBody:
        required: true
        content:
          model/gltf-binary:
            schema:
              type: string
              format: binary
      responses:
        '200':
          description: Fichier téléversé
        '400':
          description: Format invalide, taille > 50 Mo ou policy Storage refusée
        '401':
          description: Non authentifié
        '403':
          description: Accès refusé
```
