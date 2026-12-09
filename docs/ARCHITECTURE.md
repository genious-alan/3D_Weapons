# Dossier d'architecture logicielle — 3D Weapons

Ce document présente l'architecture technique, les choix de conception, les flux de données et les mécanismes de sécurité de la plateforme **3D Weapons**.

---

## 1. Vue d'ensemble architecturale

**3D Weapons** est une **Single Page Application (SPA)** moderne reposant sur :

- **Frontend :** React 19 + TypeScript 6 (mode strict sans `any`) + Vite 8.
- **Moteur 3D :** Three.js (`0.187`) via **React Three Fiber** (`@react-three/fiber`) et `@react-three/drei`, chargé à la demande (*lazy loading*) pour préserver la légèreté du catalogue.
- **Design System :** Tailwind CSS v4 avec variables CSS dynamiques pour le mode Jour / Nuit (`--canvas`, `--paper`, `--surface`) et typographie éditoriale (*Bodoni Moda* + *Inter*).
- **Backend Full-Stack :** Supabase (**PostgreSQL** avec Row Level Security, **Supabase Auth** JWT, **Supabase Storage** pour les modèles binaires `.glb`).
- **Export documentaire :** génération de devis PDF côté client (`jsPDF`) + feuille de style `@media print`.

---

## 2. Justification des choix techniques

### 2.1 Moteur 3D : React Three Fiber vs moteurs lourds

| Critère | React Three Fiber + Three.js *(retenu)* | Unity WebGL | Babylon.js |
| --- | --- | --- | --- |
| Intégration React 19 | Native (composants déclaratifs, hooks `useFrame`) | Pont JS/WASM complexe | Impératif, wrapper tiers |
| Poids du bundle initial | Léger + *code splitting* (`React.lazy`) | Très lourd (20–50 Mo WASM) | Moyen à lourd |
| Temps de chargement mobile | Rapide (WebGL 2.0 direct) | Lent sur mobile | Moyen |
| Synchronisation UI ↔ 3D | État React direct (`currentStep`, `selectedPartId`) | Sérialisation JSON coûteuse | Synchronisation manuelle |

### 2.2 Styles : Tailwind CSS v4

- **Performance :** compilation JIT native via `@tailwindcss/vite`, zéro surcharge runtime contrairement au CSS-in-JS.
- **Thématisation Jour / Nuit :** utilisation de `@theme inline` et `@custom-variant dark` dans `src/index.css`, offrant **3 niveaux de profondeur** (`--canvas`, `--paper`, `--surface`) sans dupliquer les feuilles de style.

### 2.3 Rendu 3D hybride : `.glb` (glTF 2.0 / Draco) + `ProceduralWeapon`

- **Format `.glb` unique** : empaquette géométrie, hiérarchie de maillages nommés (`meshName`) et textures dans un seul fichier servi depuis le bucket public `weapon-models`. Le décodeur **Draco** intégré réduit la taille des maillages de 5× à 10×.
- **Résilience (`ModelErrorBoundary` + `ProceduralWeapon`)** : si une arme ne possède pas encore de fichier `.glb` ou si le chargement réseau échoue, le visualiseur bascule automatiquement sur une géométrie 3D procédurale respectant les mêmes `meshName` (`canon`, `culasse`, `chargeur`, `crosse`, `organe_visee`), garantissant que l'animation d'éclatement reste 100 % fonctionnelle.

### 2.4 Persistance hybride : Supabase + `localStorage`

| Données | Support de stockage | Justification |
| --- | --- | --- |
| Profils, Catalogue (`weapons`, `weapon_parts`), Devis (`quotes`) | **Supabase PostgreSQL** | Source de vérité partagée, intégrité référentielle, sécurité RLS. |
| Fichiers 3D `.glb` | **Supabase Storage (`weapon-models`)** | Stockage objet avec URL publique directe pour `GLTFLoader`. |
| Panier en cours (`3d-weapons:panier:v1`) | **`localStorage`** | Réactivité instantanée (0 latence réseau) avant validation du devis. |
| Préférence Jour / Nuit (`3d-weapons:theme:v1`) | **`localStorage`** | Restauration immédiate du thème dès le premier rendu. |

---

## 3. Diagrammes d'architecture

### 3.1 Composants et flux de données

```mermaid
flowchart TB
    subgraph UI["Couche Présentation (React 19)"]
        Nav["Navbar & ProfileSwitcher"]
        Cat["CatalogPage & HeroPreview3D"]
        Det["WeaponDetailPage"]
        Cart["CartAndQuotePage"]
        Arm["ArmorerPage"]
        Help["HelpAndLegalPage"]
        Toast["ToastContainer"]
    end

    subgraph Ctx["Couche Contextes & État Global"]
        AppCtx["AppContext (Store métier)"]
        ThemeCtx["ThemeContext (Jour / Nuit)"]
        ToastCtx["ToastContext (Notifications)"]
    end

    subgraph Svc["Couche Services & Persistance"]
        AuthSvc["authService.ts"]
        WpnSvc["weaponsService.ts"]
        QuoteSvc["quotesService.ts"]
        Local["localStorage (Panier & Thème)"]
    end

    subgraph Back["Supabase Full-Stack"]
        SupaAuth["Supabase Auth (JWT)"]
        SupaDB["PostgreSQL + RLS (profiles, weapons, weapon_parts, quotes)"]
        SupaStore["Storage (bucket weapon-models .glb)"]
    end

    subgraph Engine3D["Moteur 3D (WeaponViewer3D)"]
        Viewer["WeaponViewer3D (Canvas + Capsule)"]
        Boundary["ModelErrorBoundary"]
        Glb["GlbWeapon (GLTFLoader)"]
        Proc["ProceduralWeapon (Secours)"]
        Anim["useExplodeAnimation (useFrame)"]
    end

    Nav & Cat & Det & Cart & Arm & Help --> AppCtx
    Nav & Help --> ThemeCtx
    Cat & Det & Cart & Arm & Nav --> ToastCtx
    ToastCtx --> Toast

    AppCtx --> AuthSvc & WpnSvc & QuoteSvc
    AppCtx --> Local
    ThemeCtx --> Local

    AuthSvc --> SupaAuth
    AuthSvc & WpnSvc & QuoteSvc --> SupaDB
    WpnSvc --> SupaStore

    Det --> Viewer
    Viewer --> Boundary
    Boundary -->|"modelUrl valide"| Glb
    Boundary -->|"Fallback / erreur"| Proc
    Viewer --> Anim
    Glb -.->|"URL publique .glb"| SupaStore
```

---

### 3.2 Séquence — Cinématique 3D pas à pas synchronisée

```mermaid
sequenceDiagram
    actor U as Utilisateur
    participant Page as WeaponDetailPage
    participant Viewer as WeaponViewer3D
    participant Anim as useExplodeAnimation
    participant Three as Scène Three.js

    U->>Page: Clic sur "Pièce suivante" ou ligne "03. Chargeur"
    Page->>Page: Met à jour currentStep (etape = 3)
    Page->>Viewer: Passe currentStep=3 et selectedPartId
    Viewer->>Anim: Recalcule cibles (pièces 1..3 éclatées, pièce 3 active)
    loop Chaque frame (60 FPS)
        Anim->>Three: Interpolation lerp position + émission orange (#F97316)
    end
    Page->>U: Met à jour la carte d'inspection active (rôle, statut, prix)

    U->>Three: Clic direct sur un maillage 3D (ex. "canon")
    Three->>Viewer: Raycasting -> trouve WeaponPart par meshName
    Viewer->>Page: onSelectPart(piece)
    Page->>Page: Synchronise currentStep sur l'étape de la pièce
```

---

### 3.3 Flux — Import `.glb` et extraction des `meshName` (`ArmorerPage`)

```mermaid
flowchart LR
    A["Sélection fichier .glb (ArmorerPage)"] --> B{"Extension .glb ?"}
    B -- Non --> E1["Toast Erreur : format refusé"]
    B -- Oui --> C["URL.createObjectURL locale"]
    C --> D["extraireMaillagesGlb (glbInspector.ts)"]
    D --> E["Pré-remplissage des blocs Pièces (meshName, ordre, axes X/Y/Z)"]
    E --> F["Ajustement par l'Armurier (+ Ajouter / Réordonner)"]
    F --> G["Soumission formulaire"]
    G --> H["uploadWeaponModel -> Bucket weapon-models"]
    H --> I{"Upload OK (RLS is_armorer) ?"}
    I -- Non --> E2["Toast Erreur : échec upload"]
    I -- Oui --> J["createWeapon / updateWeapon (PostgreSQL weapons + weapon_parts)"]
    J --> K["Mise à jour AppContext + Toast Succès"]
```

---

## 4. Conventions, ergonomie et sécurité

### 4.1 Conventions de code
- **Typage strict :** TypeScript configuré sans `any` ; séparation systématique entre définition de contexte (`useApp.ts`, `useTheme.ts`, `useToast.ts`) et Provider (`*Context.tsx`) afin de préserver le **Fast Refresh** de Vite.
- **Mapping de couche :** la convention `snake_case` reste confinée aux services SQL (`src/services/`), tandis que le domaine et l'UI manipulent exclusivement du `camelCase` (`src/types/domain.ts`).
- **Interface en français :** labels, commentaires techniques, notifications et export PDF intégralement rédigés en français.

### 4.2 Thème Jour / Nuit et Notifications (Toasts)
- **Thème (`ThemeContext`) :** bascule la classe `dark` sur `<html>` et persiste le choix dans `localStorage`. Les 3 variables `--canvas`, `--paper` et `--surface` assurent une hiérarchie visuelle nette dans les deux modes.
- **Notifications (`ToastContext` + `ToastContainer`) :** pile flottante non bloquante en haut à droite (fermeture automatique après 4 s + bouton manuel), déclinée en 3 variantes sémantiques : **Succès** (vert émeraude), **Avertissement** (ambre) et **Erreur** (rouge).

### 4.3 Sécurité des habilitations par rôle (RBAC)
La sécurité suit le principe de **défense en profondeur** :
1. **Garde Frontend (`App.tsx` & `AppContext.tsx`) :** la route `armurier` et les boutons d'administration sont masqués et bloqués si `utilisateur.role !== 'ARMORER'` ou si `numeroLicence` est absent.
2. **Enforcement Backend (PostgreSQL RLS & Storage Policies) :** chaque requête d'écriture sur `weapons`, `weapon_parts` et `storage.objects` vérifie côté serveur `public.is_armorer()` via le jeton JWT authentifié, empêchant tout contournement depuis le navigateur.
