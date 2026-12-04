import { useMemo } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';

/* ---------------------------------------------------------------
   Chargement d'un modèle .glb (compression Draco prise en charge).
   La scène est clonée, matériaux compris, pour que l'animation et
   la surbrillance n'altèrent pas le modèle mis en cache.
   --------------------------------------------------------------- */

export function GlbWeapon({ url }: { url: string }) {
  // `true` active le décodeur Draco fourni par drei.
  const { scene } = useGLTF(url, true);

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
