# 3D Weapons

> Plateforme e-commerce interactive et visualiseur 3D d'armement civil et militaire avec décomposition pas à pas, nomenclature synchronisée et génération de devis officiels.

![React 19](https://img.shields.io/badge/React-19.3-61DAFB?logo=react&logoColor=000000)
![TypeScript](https://img.shields.io/badge/TypeScript-6.0-3178C6?logo=typescript&logoColor=ffffff)
![Three.js / R3F](https://img.shields.io/badge/Three.js%20%2F%20R3F-0.187-000000?logo=threedotjs&logoColor=ffffff)
![Tailwind CSS v4](https://img.shields.io/badge/Tailwind%20CSS-v4-06B6D4?logo=tailwindcss&logoColor=ffffff)
![Supabase](https://img.shields.io/badge/Supabase-Full--Stack-3ECF8E?logo=supabase&logoColor=ffffff)

---

## Fonctionnalités principales

- **Catalogue filtrable & Hero 3D interactif** : filtrage par catégorie (`Civil`, `Militaire`) et statut (`Disponible`, `Sur devis`), recherche par nom ou référence, et aperçu 3D interactif dès la page d'accueil.
- **Explorateur 3D pas à pas synchronisé** : rotation 360°, zoom, vue éclatée progressive pilotée par une capsule flottante (`Étape X / N`) synchronisée en temps réel avec la nomenclature latérale et la surbrillance des maillages.
- **Mode procédural de secours** : en l'absence de fichier `.glb` ou en cas d'erreur de chargement réseau, une géométrie 3D procédurale de substitution garantit la continuité d'affichage.
- **Panier & Devis officiel PDF** : ajout d'armes complètes ou de pièces remplaçables, contrôle du numéro de licence d'acquisition, gestion des articles `Sur devis`, impression A4 et export PDF direct via `jsPDF`.
- **Espace Armurier (RBAC)** : réservé aux comptes habilités (`ARMORER`), permettant l'import de modèles `.glb` vers Supabase Storage avec extraction automatique des `meshName`, la configuration progressive des pièces, la gestion des statuts et le masquage/affichage temporaire d'une arme dans le catalogue.
- **Ergonomie, Mode Jour/Nuit & Conformité légale** : interface responsive mobile (menu burger, contrôles tactiles 3D), thème Jour/Nuit persisté, notifications flottantes (Toasts), centre d'aide/FAQ, formulaire de contact et politique de confidentialité conforme au cadre réglementaire camerounais.

---

## Prérequis système

- **Node.js** `20+`
- **npm** `10+`
- Un navigateur moderne compatible **WebGL 2.0** (Chrome, Firefox, Edge ou Safari récent)
- Un projet **Supabase** configuré (PostgreSQL, Auth et bucket Storage `weapon-models`)

---

## Lancement rapide

```bash
# 1. Cloner le dépôt
git clone https://github.com/<votre-organisation>/3D_Weapons.git && cd 3D_Weapons

# 2. Installer les dépendances
npm install

# 3. Créer le fichier d'environnement local et renseigner vos clés Supabase
cp .env.example .env

# 4. Lancer le serveur de développement
npm run dev
```

### Scripts disponibles

| Commande          | Description                                      |
| ----------------- | ------------------------------------------------ |
| `npm run dev`     | Démarre le serveur de développement Vite         |
| `npm run build`   | Vérifie TypeScript (`tsc -b`) et génère `dist/`  |
| `npm run preview` | Prévisualise le build de production localement   |
| `npm run lint`    | Analyse statique ESLint sur l'ensemble du projet |

---

## Architecture du dépôt

```text
3D_Weapons/
├── .env.example                 # Modèle de variables d'environnement Supabase
├── package.json                 # Dépendances et scripts Vite / TypeScript
├── docs/                        # Documentation technique et d'exploitation
│   ├── INSTALLATION.md          # Guide d'installation locale et configuration Supabase
│   ├── ARCHITECTURE.md          # Architecture logicielle, UML et flux de données
│   ├── API.md                   # Contrats de services Supabase, tables SQL et RLS
│   └── EXPLOITATION.md          # Déploiement (Vercel), maintenance et sauvegardes
└── src/
    ├── App.tsx                  # Routage interne et structure globale
    ├── main.tsx                 # Point d'entrée et providers (Theme, Toast, App)
    ├── index.css                # Charte graphique Tailwind v4 et thèmes Jour/Nuit
    ├── lib/
    │   └── supabase.ts          # Client Supabase unique
    ├── types/
    │   ├── domain.ts            # Modèles métier (User, Weapon, WeaponPart, CartItem, Quote)
    │   └── navigation.ts        # Types de routes et onglets d'aide
    ├── context/                 # Store global (AppContext), Thème (ThemeContext) et Toasts
    ├── services/                # Couche d'accès Supabase (auth, weapons/Storage, quotes)
    ├── pages/
    │   ├── CatalogPage.tsx      # Hero 3D, filtres pilules et grille catalogue
    │   ├── WeaponDetailPage.tsx # Fiche produit et explorateur 3D pas à pas
    │   ├── CartAndQuotePage.tsx # Panier, génération de devis et export PDF
    │   ├── ArmorerPage.tsx      # Administration du catalogue et import .glb
    │   └── HelpAndLegalPage.tsx # FAQ, Contact, Politique de confidentialité et CGU
    ├── components/
    │   ├── Navbar.tsx           # En-tête fixe desktop et menu burger mobile
    │   ├── Footer.tsx           # Pied de page et accès directs aux sections légales
    │   ├── HeroPreview3D.tsx    # Aperçu 3D interactif de la page d'accueil
    │   ├── WeaponViewer3D.tsx   # Scène 3D plein cadre et capsule de contrôle
    │   ├── ProfileSwitcher.tsx  # Modal d'authentification Supabase et gestion de session
    │   ├── WeaponCard.tsx       # Carte produit éditoriale
    │   ├── ToastContainer.tsx   # Conteneur de notifications flottantes
    │   └── viewer/              # GlbWeapon, ProceduralWeapon, ErrorBoundary, useExplodeAnimation
    ├── utils/                   # Export PDF (jsPDF), formatage FCFA, inspecteur .glb
    └── data/                    # Jeux de données de démonstration
```

---

## Documentation détaillée

- [Guide d'installation & configuration](docs/INSTALLATION.md)
- [Architecture technique & conception](docs/ARCHITECTURE.md)
- [Référence des services & base de données (API / SQL / RLS)](docs/API.md)
- [Guide d'exploitation & déploiement](docs/EXPLOITATION.md)

---

## Crédits

Projet académique réalisé par le **Groupe 207** — **ENSPD** (École Nationale Supérieure Polytechnique de Douala), filière **Génie Logiciel**.
