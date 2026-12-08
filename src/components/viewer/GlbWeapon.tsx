import { useMemo } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';

/* ---------------------------------------------------------------
   Chargement d'un modèle .glb (compression Draco prise en charge).
   La scène est clonée, matériaux compris, pour que l'animation et
   la surbrillance n'altèrent pas le modèle mis en cache.
   --------------------------------------------------------------- */

/**
 * Décodeur Draco servi localement depuis public/draco/ (copié depuis
 * three/examples/jsm/libs/draco/gltf) : la démonstration fonctionne
 * sans accès Internet, contrairement au décodeur CDN par défaut de drei.
 */
const CHEMIN_DRACO = `${import.meta.env.BASE_URL}draco/`;

export function GlbWeapon({ url }: { url: string }) {
  const { scene } = useGLTF(url, CHEMIN_DRACO);

  const copie = useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse((objet) => {
      if (objet instanceof THREE.Mesh) {
        const materiau: THREE.Material | THREE.Material[] = objet.material;
        objet.material = Array.isArray(materiau) ? materiau.map((m) => m.clone()) : materiau.clone();
      }
    });
    return clone;
  }, [scene]);

  return <primitive object={copie} />;
}
