import type { Weapon } from '../types/domain';

/* ---------------------------------------------------------------
   Données initiales du catalogue (prix en FCFA).

   Convention d'orientation des modèles :
     +X = bouche du canon (avant)   -X = arrière (crosse)
     +Y = haut                      -Y = bas
     +Z = côté droit de l'arme
   Les vecteurs positionExplode sont des déplacements relatifs
   à la position assemblée de chaque pièce.
   --------------------------------------------------------------- */

export const mockWeapons: Weapon[] = [
  {
    id: 'wpn-pr308',
    reference: 'PR-308',
    nom: 'Fusil de précision PR-308',
    categorie: 'Civil',
    statut: 'Disponible',
    prixBase: 1_850_000,
    description:
      'Carabine à verrou en calibre .308 Winchester destinée au tir sportif longue distance. ' +
      'Canon lourd flottant, crosse ajustable et rail Picatinny pour optique.',
    pieces: [
      {
        id: 'pr308-canon',
        nomPiece: 'Canon lourd 24"',
        meshName: 'canon',
        roleDescription: 'Guide le projectile et lui imprime sa rotation (rayures 1:10").',
        remplacable: true,
        prixUnitaire: 420_000,
        positionExplode: [1.6, 0, 0],
      },
      {
        id: 'pr308-culasse',
        nomPiece: 'Culasse à verrou',
        meshName: 'culasse',
        roleDescription: 'Assure le chargement, le verrouillage et l\'extraction de la munition.',
        remplacable: true,
        prixUnitaire: 310_000,
        positionExplode: [-0.4, 0.7, 0.6],
      },
      {
        id: 'pr308-chargeur',
        nomPiece: 'Chargeur 5 coups',
        meshName: 'chargeur',
        roleDescription: 'Contient et présente les cartouches à la culasse.',
        remplacable: true,
        prixUnitaire: 45_000,
        positionExplode: [0, -0.9, 0],
      },
      {
        id: 'pr308-crosse',
        nomPiece: 'Crosse ajustable',
        meshName: 'crosse',
        roleDescription: 'Assure l\'appui épaule et le réglage de la longueur de tir.',
        remplacable: true,
        prixUnitaire: 260_000,
        positionExplode: [-1.4, 0, 0],
      },
      {
        id: 'pr308-organe-visee',
        nomPiece: 'Lunette 5-25x56',
        meshName: 'organe_visee',
        roleDescription: 'Permet la visée de précision à longue distance.',
        remplacable: true,
        prixUnitaire: 690_000,
        positionExplode: [0, 1.1, 0],
      },
    ],
  },
  {
    id: 'wpn-tp9',
    reference: 'TP-9',
    nom: 'Pistolet tactique TP-9',
    categorie: 'Civil',
    statut: 'Disponible',
    prixBase: 640_000,
    description:
      'Pistolet semi-automatique en 9×19 mm à carcasse polymère, conçu pour le tir sportif ' +
      'et la défense. Glissière usinée pour mire point rouge.',
    pieces: [
      {
        id: 'tp9-canon',
        nomPiece: 'Canon 4,5"',
        meshName: 'canon',
        roleDescription: 'Guide le projectile ; se verrouille dans la glissière au départ du coup.',
        remplacable: true,
        prixUnitaire: 95_000,
        positionExplode: [0.7, 0.15, 0],
      },
      {
        id: 'tp9-culasse',
        nomPiece: 'Glissière-culasse',
        meshName: 'culasse',
        roleDescription: 'Recule au tir, éjecte l\'étui et réarme le mécanisme.',
        remplacable: true,
        prixUnitaire: 140_000,
        positionExplode: [0.2, 0.6, 0],
      },
      {
        id: 'tp9-chargeur',
        nomPiece: 'Chargeur 17 coups',
        meshName: 'chargeur',
        roleDescription: 'Alimente l\'arme par la poignée.',
        remplacable: true,
        prixUnitaire: 28_000,
        positionExplode: [0, -0.8, 0],
      },
      {
        id: 'tp9-crosse',
        nomPiece: 'Carcasse-poignée polymère',
        meshName: 'crosse',
        roleDescription: 'Pièce porteuse numérotée intégrant la poignée et le mécanisme de détente.',
        remplacable: false,
        prixUnitaire: 180_000,
        positionExplode: [-0.3, -0.2, 0],
      },
      {
        id: 'tp9-organe-visee',
        nomPiece: 'Viseur point rouge',
        meshName: 'organe_visee',
        roleDescription: 'Accélère l\'acquisition de la cible.',
        remplacable: true,
        prixUnitaire: 165_000,
        positionExplode: [0, 1, 0],
      },
    ],
  },
  {
    id: 'wpn-fa556',
    reference: 'FA-556',
    nom: 'Fusil d\'assaut FA-556',
    categorie: 'Militaire',
    statut: 'Sur devis',
    prixBase: 3_200_000,
    description:
      'Fusil d\'assaut en 5,56×45 mm OTAN à emprunt de gaz, tir sélectif. Réservé aux ' +
      'forces habilitées ; tarif établi sur devis après vérification de l\'habilitation.',
    pieces: [
      {
        id: 'fa556-canon',
        nomPiece: 'Canon 14,5" avec cache-flamme',
        meshName: 'canon',
        roleDescription: 'Guide le projectile et prélève les gaz d\'emprunt.',
        remplacable: true,
        prixUnitaire: 520_000,
        positionExplode: [1.5, 0, 0],
      },
      {
        id: 'fa556-culasse',
        nomPiece: 'Ensemble culasse-transporteur',
        meshName: 'culasse',
        roleDescription: 'Verrouille, percute, extrait et éjecte sous l\'action des gaz.',
        remplacable: true,
        prixUnitaire: 380_000,
        positionExplode: [-0.3, 0.6, 0.7],
      },
      {
        id: 'fa556-chargeur',
        nomPiece: 'Chargeur STANAG 30 coups',
        meshName: 'chargeur',
        roleDescription: 'Alimente l\'arme en munitions.',
        remplacable: true,
        prixUnitaire: 35_000,
        positionExplode: [0.1, -1, 0],
      },
      {
        id: 'fa556-crosse',
        nomPiece: 'Crosse télescopique',
        meshName: 'crosse',
        roleDescription: 'Appui épaule réglable sur 6 positions.',
        remplacable: true,
        prixUnitaire: 150_000,
        positionExplode: [-1.3, 0, 0],
      },
      {
        id: 'fa556-organe-visee',
        nomPiece: 'Viseur holographique',
        meshName: 'organe_visee',
        roleDescription: 'Visée rapide à deux yeux ouverts en combat rapproché.',
        remplacable: true,
        prixUnitaire: 480_000,
        positionExplode: [0, 1, 0],
      },
    ],
  },
];
