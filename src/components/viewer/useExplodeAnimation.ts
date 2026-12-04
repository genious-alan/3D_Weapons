import { useLayoutEffect, useRef, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { WeaponPart } from '../../types/domain';

/* ---------------------------------------------------------------
   Animation d'éclatement pas à pas et surbrillance des pièces.

   Chaque pièce est repérée dans la scène par son `name`, qui doit
   être strictement égal à son `meshName`. Le vecteur
   `positionExplode` est exprimé dans le repère de l'assemblage,
   puis converti dans le repère local du parent de la pièce (utile
   pour les .glb dont la hiérarchie comporte des transformations).
   --------------------------------------------------------------- */

const ORANGE = new THREE.Color('#F97316');
const VITESSE_DEPLACEMENT = 6;
const VITESSE_SURBRILLANCE = 10;
const INTENSITE_ACTIVE = 0.85;
const INTENSITE_SURVOL = 0.3;

type MateriauEmissif = THREE.Material & { emissive: THREE.Color; emissiveIntensity: number };

interface EmissionInitiale {
  couleur: THREE.Color;
  intensite: number;
}

interface EntreePiece {
  piece: WeaponPart;
  index: number;
  objet: THREE.Object3D;
  origine: THREE.Vector3;
  eclatementLocal: THREE.Vector3;
  materiaux: { materiau: MateriauEmissif; initial: EmissionInitiale }[];
}

function estEmissif(materiau: THREE.Material): materiau is MateriauEmissif {
  return 'emissive' in materiau && materiau.emissive instanceof THREE.Color;
}

/** Mémorise une valeur initiale dans userData (une seule fois). */
function memoriserOrigine(objet: THREE.Object3D): THREE.Vector3 {
  const existante: unknown = objet.userData.origineEclatement;
  if (existante instanceof THREE.Vector3) return existante;
  const origine = objet.position.clone();
  objet.userData.origineEclatement = origine;
  return origine;
}

function memoriserEmission(materiau: MateriauEmissif): EmissionInitiale {
  const existante: unknown = materiau.userData.emissionInitiale;
  if (
    typeof existante === 'object' &&
    existante !== null &&
    'couleur' in existante &&
    existante.couleur instanceof THREE.Color &&
    'intensite' in existante &&
    typeof existante.intensite === 'number'
  ) {
    return { couleur: existante.couleur, intensite: existante.intensite };
  }
  const initiale: EmissionInitiale = {
    couleur: materiau.emissive.clone(),
    intensite: materiau.emissiveIntensity,
  };
  materiau.userData.emissionInitiale = initiale;
  return initiale;
}

/** Convertit un vecteur du repère racine vers le repère local du parent de l'objet. */
function versRepereParent(vecteur: THREE.Vector3, objet: THREE.Object3D, racine: THREE.Object3D): THREE.Vector3 {
  if (!objet.parent || objet.parent === racine) return vecteur.clone();
  const matrice = new THREE.Matrix4().copy(objet.parent.matrixWorld).invert().multiply(racine.matrixWorld);
  const origine = new THREE.Vector3().applyMatrix4(matrice);
  return vecteur.clone().applyMatrix4(matrice).sub(origine);
}

interface OptionsEclatement {
  racine: RefObject<THREE.Group | null>;
  pieces: WeaponPart[];
  etape: number;
  meshActif: string | null;
  meshSurvole: string | null;
  /** Reçoit la liste des meshName introuvables dans le modèle. */
  onResolution?: (manquants: string[]) => void;
}

export function useExplodeAnimation({
  racine,
  pieces,
  etape,
  meshActif,
  meshSurvole,
  onResolution,
}: OptionsEclatement): void {
  const entrees = useRef<EntreePiece[]>([]);

  // Repérage des pièces dans la scène après le montage du modèle.
  useLayoutEffect(() => {
    const groupe = racine.current;
    if (!groupe) return;
    groupe.updateWorldMatrix(true, true);

    const manquants: string[] = [];
    entrees.current = pieces.flatMap((piece, index): EntreePiece[] => {
      const objet = groupe.getObjectByName(piece.meshName);
      if (!objet) {
        manquants.push(piece.meshName);
        return [];
      }
      const materiaux: EntreePiece['materiaux'] = [];
      objet.traverse((enfant) => {
        if (!(enfant instanceof THREE.Mesh)) return;
        const liste: THREE.Material[] = Array.isArray(enfant.material) ? enfant.material : [enfant.material];
        for (const materiau of liste) {
          if (estEmissif(materiau)) materiaux.push({ materiau, initial: memoriserEmission(materiau) });
        }
      });
      return [
        {
          piece,
          index,
          objet,
          origine: memoriserOrigine(objet),
          eclatementLocal: versRepereParent(new THREE.Vector3(...piece.positionExplode), objet, groupe),
          materiaux,
        },
      ];
    });
    onResolution?.(manquants);
  }, [racine, pieces, onResolution]);

  // Interpolation fluide, indépendante de la fréquence d'images.
  useFrame((_, delta) => {
    animerPieces(entrees.current, etape, meshActif, meshSurvole, delta);
  });
}

/**
 * Fait glisser chaque pièce vers sa cible et ajuste sa teinte émissive.
 * (Fonction hors hook : les objets Three.js sont mutés volontairement.)
 */
function animerPieces(
  entrees: EntreePiece[],
  etape: number,
  meshActif: string | null,
  meshSurvole: string | null,
  delta: number,
): void {
  const facteurPosition = 1 - Math.exp(-VITESSE_DEPLACEMENT * delta);
  const facteurCouleur = 1 - Math.exp(-VITESSE_SURBRILLANCE * delta);
  const { lerp } = THREE.MathUtils;

  for (const entree of entrees) {
    const eclatee = entree.index <= etape - 1;
    const { objet, origine, eclatementLocal } = entree;
    const cibleX = origine.x + (eclatee ? eclatementLocal.x : 0);
    const cibleY = origine.y + (eclatee ? eclatementLocal.y : 0);
    const cibleZ = origine.z + (eclatee ? eclatementLocal.z : 0);
    objet.position.set(
      lerp(objet.position.x, cibleX, facteurPosition),
      lerp(objet.position.y, cibleY, facteurPosition),
      lerp(objet.position.z, cibleZ, facteurPosition),
    );

    const active = entree.piece.meshName === meshActif;
    const survolee = entree.piece.meshName === meshSurvole;
    for (const { materiau, initial } of entree.materiaux) {
      const couleurCible = active || survolee ? ORANGE : initial.couleur;
      const intensiteCible = active ? INTENSITE_ACTIVE : survolee ? INTENSITE_SURVOL : initial.intensite;
      materiau.emissive.lerp(couleurCible, facteurCouleur);
      materiau.emissiveIntensity = lerp(materiau.emissiveIntensity, intensiteCible, facteurCouleur);
    }
  }
}
