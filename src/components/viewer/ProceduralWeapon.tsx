import type { ReactNode } from 'react';
import { RoundedBox } from '@react-three/drei';
import type { Weapon } from '../../types/domain';

/* ---------------------------------------------------------------
   Assemblage procédural de secours (aucun fichier .glb).
   Chaque pièce est un <group> dont le `name` est égal à son
   meshName, afin d'être animée exactement comme un modèle .glb.

   Repère : +X = bouche du canon, +Y = haut (cf. mockWeapons.ts).
   --------------------------------------------------------------- */

const DEMI_PI = Math.PI / 2;

type Gabarit = 'fusil' | 'pistolet';

/* Matériaux (une instance par maillage pour une surbrillance indépendante). */
function Metal() {
  return <meshStandardMaterial color="#3b3f45" metalness={0.55} roughness={0.38} />;
}
function Polymere() {
  return <meshStandardMaterial color="#1f1f1f" metalness={0.1} roughness={0.75} />;
}
function Optique() {
  return <meshStandardMaterial color="#141414" metalness={0.7} roughness={0.2} />;
}

/* ---------------- Fusil (précision / assaut) ---------------- */

const FUSIL: Record<string, () => ReactNode> = {
  canon: () => (
    <>
      <mesh position={[1.55, 0.08, 0]} rotation={[0, 0, DEMI_PI]}>
        <cylinderGeometry args={[0.055, 0.055, 1.9, 24]} />
        <Metal />
      </mesh>
      <mesh position={[2.55, 0.08, 0]} rotation={[0, 0, DEMI_PI]}>
        <cylinderGeometry args={[0.085, 0.085, 0.22, 24]} />
        <Metal />
      </mesh>
      <RoundedBox args={[0.9, 0.2, 0.2]} radius={0.03} smoothness={3} position={[1.0, 0.06, 0]}>
        <Polymere />
      </RoundedBox>
    </>
  ),
  culasse: () => (
    <>
      <RoundedBox args={[1.0, 0.3, 0.26]} radius={0.04} smoothness={3} position={[0.05, 0.06, 0]}>
        <Metal />
      </RoundedBox>
      <mesh position={[-0.2, 0.12, 0.2]} rotation={[DEMI_PI, 0, 0]}>
        <cylinderGeometry args={[0.025, 0.025, 0.25, 16]} />
        <Metal />
      </mesh>
      <mesh position={[-0.2, 0.12, 0.34]}>
        <sphereGeometry args={[0.05, 20, 20]} />
        <Metal />
      </mesh>
    </>
  ),
  chargeur: () => (
    <RoundedBox args={[0.24, 0.55, 0.15]} radius={0.02} smoothness={3} position={[0.25, -0.33, 0]} rotation={[0, 0, 0.08]}>
      <Polymere />
    </RoundedBox>
  ),
  crosse: () => (
    <>
      <RoundedBox args={[0.2, 0.45, 0.18]} radius={0.04} smoothness={3} position={[-0.38, -0.25, 0]} rotation={[0, 0, 0.3]}>
        <Polymere />
      </RoundedBox>
      <RoundedBox args={[1.0, 0.3, 0.2]} radius={0.05} smoothness={3} position={[-0.98, -0.02, 0]}>
        <Polymere />
      </RoundedBox>
      <RoundedBox args={[0.06, 0.42, 0.22]} radius={0.02} smoothness={3} position={[-1.5, -0.04, 0]}>
        <Metal />
      </RoundedBox>
    </>
  ),
  organe_visee: () => (
    <>
      <mesh position={[0.05, 0.42, 0]} rotation={[0, 0, DEMI_PI]}>
        <cylinderGeometry args={[0.075, 0.075, 0.8, 24]} />
        <Optique />
      </mesh>
      <mesh position={[0.52, 0.42, 0]} rotation={[0, 0, -DEMI_PI]}>
        <cylinderGeometry args={[0.11, 0.075, 0.2, 24]} />
        <Optique />
      </mesh>
      <mesh position={[-0.42, 0.42, 0]} rotation={[0, 0, -DEMI_PI]}>
        <cylinderGeometry args={[0.075, 0.095, 0.15, 24]} />
        <Optique />
      </mesh>
      {[-0.15, 0.25].map((x) => (
        <mesh key={x} position={[x, 0.28, 0]}>
          <boxGeometry args={[0.08, 0.14, 0.1]} />
          <Metal />
        </mesh>
      ))}
    </>
  ),
};

/* ---------------- Pistolet ---------------- */

const PISTOLET: Record<string, () => ReactNode> = {
  canon: () => (
    <mesh position={[0.12, 0.17, 0]} rotation={[0, 0, DEMI_PI]}>
      <cylinderGeometry args={[0.045, 0.045, 1.04, 20]} />
      <Metal />
    </mesh>
  ),
  culasse: () => (
    <RoundedBox args={[1.15, 0.22, 0.2]} radius={0.03} smoothness={3} position={[0.05, 0.17, 0]}>
      <Metal />
    </RoundedBox>
  ),
  chargeur: () => (
    <group position={[-0.36, -0.44, 0]} rotation={[0, 0, -0.22]}>
      <RoundedBox args={[0.22, 0.66, 0.15]} radius={0.02} smoothness={3}>
        <Metal />
      </RoundedBox>
      <RoundedBox args={[0.27, 0.05, 0.18]} radius={0.015} smoothness={3} position={[0, -0.34, 0]}>
        <Polymere />
      </RoundedBox>
    </group>
  ),
  crosse: () => (
    <>
      <RoundedBox args={[1.05, 0.16, 0.18]} radius={0.02} smoothness={3} position={[0, -0.02, 0]}>
        <Polymere />
      </RoundedBox>
      <RoundedBox args={[0.3, 0.62, 0.2]} radius={0.04} smoothness={3} position={[-0.33, -0.38, 0]} rotation={[0, 0, -0.22]}>
        <Polymere />
      </RoundedBox>
      <mesh position={[0.05, -0.2, 0]}>
        <boxGeometry args={[0.28, 0.04, 0.12]} />
        <Polymere />
      </mesh>
    </>
  ),
  organe_visee: () => (
    <>
      <mesh position={[-0.18, 0.305, 0]}>
        <boxGeometry args={[0.26, 0.05, 0.16]} />
        <Metal />
      </mesh>
      <RoundedBox args={[0.24, 0.16, 0.16]} radius={0.03} smoothness={3} position={[-0.18, 0.4, 0]}>
        <Optique />
      </RoundedBox>
    </>
  ),
};

/** Pièce sans forme prédéfinie : bloc générique aligné sous l'arme. */
function PieceGenerique({ index }: { index: number }) {
  return (
    <RoundedBox args={[0.3, 0.2, 0.2]} radius={0.03} smoothness={3} position={[index * 0.45 - 1, -0.9, 0.5]}>
      <Metal />
    </RoundedBox>
  );
}

/** Choix du gabarit à partir du nom de l'arme (mode secours uniquement). */
function gabaritDe(weapon: Weapon): Gabarit {
  return /pistolet/i.test(weapon.nom) ? 'pistolet' : 'fusil';
}

export function ProceduralWeapon({ weapon }: { weapon: Weapon }) {
  const formes = gabaritDe(weapon) === 'pistolet' ? PISTOLET : FUSIL;
  return (
    <group name="assemblage_procedural">
      {weapon.pieces.map((piece, index) => {
        const forme = formes[piece.meshName];
        return (
          <group key={piece.id} name={piece.meshName}>
            {forme ? forme() : <PieceGenerique index={index} />}
          </group>
        );
      })}
    </group>
  );
}
