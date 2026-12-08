import * as THREE from 'three';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

/* ---------------------------------------------------------------
   Inspection d'un fichier .glb avec Three.js (GLTFLoader + Draco)
   pour extraire automatiquement la liste des meshName.
   --------------------------------------------------------------- */

const CHEMIN_DRACO = `${import.meta.env.BASE_URL}draco/`;

/** Noms racines génériques ignorés lors de l'extraction des pièces. */
const NOMS_RACINES_IGNORES = new Set(['Scene', 'RootNode', 'AuxScene', 'OSG_Scene']);

/**
 * Charge un fichier .glb depuis une URL locale (blob:) et extrait
 * les noms uniques des maillages (Mesh) ou groupes nommés.
 */
export async function extraireMaillagesGlb(url: string): Promise<string[]> {
  const dracoLoader = new DRACOLoader();
  dracoLoader.setDecoderPath(CHEMIN_DRACO);

  const gltfLoader = new GLTFLoader();
  gltfLoader.setDRACOLoader(dracoLoader);

  try {
    const gltf = await gltfLoader.loadAsync(url);
    const nomsMeshes = new Set<string>();
    const nomsGroupes = new Set<string>();

    gltf.scene.traverse((objet: THREE.Object3D) => {
      const nom = objet.name.trim();
      if (!nom || NOMS_RACINES_IGNORES.has(nom)) return;

      if (objet instanceof THREE.Mesh) {
        nomsMeshes.add(nom);
      } else if (objet.children.length > 0 && objet.parent === gltf.scene) {
        nomsGroupes.add(nom);
      }
    });

    // Priorité aux Mesh nommés ; repli sur les groupes nommés directs si les Mesh sont anonymes.
    return nomsMeshes.size > 0 ? Array.from(nomsMeshes) : Array.from(nomsGroupes);
  } finally {
    dracoLoader.dispose();
  }
}

/** Transforme un identifiant snake_case ou camelCase en libellé commercial lisible. */
export function libelleDepuisMeshName(meshName: string): string {
  const propre = meshName
    .replace(/[_-]+/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .trim();
  if (!propre) return 'Nouvelle pièce';
  return propre.charAt(0).toUpperCase() + propre.slice(1);
}
