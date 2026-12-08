import { Suspense, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { Bounds, OrbitControls } from '@react-three/drei';
import { Layers, RotateCw } from 'lucide-react';
import type * as THREE from 'three';
import type { Weapon } from '../types/domain';
import { GlbWeapon } from './viewer/GlbWeapon';
import { ModelErrorBoundary } from './viewer/ModelErrorBoundary';
import { ProceduralWeapon } from './viewer/ProceduralWeapon';
import { useExplodeAnimation } from './viewer/useExplodeAnimation';

/* ---------------------------------------------------------------
   Aperçu 3D interactif pour la section Hero du Catalogue.
   Affiche le fichier .glb réel s'il existe, sinon la géométrie 3D.
   --------------------------------------------------------------- */

interface SceneHeroProps {
  weapon: Weapon;
  eclate: boolean;
}

function SceneHero({ weapon, eclate }: SceneHeroProps) {
  const racine = useRef<THREE.Group>(null);
  useExplodeAnimation({
    racine,
    pieces: weapon.pieces,
    etape: eclate ? weapon.pieces.length : 0,
    meshActif: null,
    meshSurvole: null,
  });

  const secours = <ProceduralWeapon weapon={weapon} />;

  return (
    <Bounds fit clip observe margin={1.35}>
      <group ref={racine}>
        {weapon.modelUrl ? (
          <ModelErrorBoundary key={weapon.modelUrl} fallback={secours}>
            <Suspense fallback={null}>
              <GlbWeapon url={weapon.modelUrl} />
            </Suspense>
          </ModelErrorBoundary>
        ) : (
          secours
        )}
      </group>
    </Bounds>
  );
}

interface HeroPreview3DProps {
  weapon?: Weapon;
  onInspecter?: (weaponId: string) => void;
}

export function HeroPreview3D({ weapon, onInspecter }: HeroPreview3DProps) {
  const [eclate, setEclate] = useState(false);

  if (!weapon) return null;

  return (
    <div className="relative h-[320px] w-full overflow-hidden rounded-2xl border border-border-subtle bg-paper/70 backdrop-blur-[1px] sm:h-[380px] dark:border-[#27272A] dark:bg-[#141416]/80">
      {/* Badge technique haut gauche */}
      <div className="pointer-events-none absolute left-4 top-4 z-10 flex items-center gap-2 rounded-full border border-border-subtle bg-paper/90 px-3 py-1 text-[11px] font-medium text-ink/80 dark:border-[#27272A] dark:bg-[#09090B]/90">
        <span className="size-2 rounded-full bg-accent" aria-hidden />
        <span>
          Vue 3D interactive · {weapon.nom} ({weapon.reference})
        </span>
      </div>

      {/* Contrôle éclatement rapide */}
      <div className="absolute right-4 top-4 z-10 flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => setEclate((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle bg-paper/90 px-2.5 py-1.5 text-[11px] font-medium text-ink transition-colors hover:border-accent hover:text-accent dark:border-[#27272A] dark:bg-[#09090B]/90"
        >
          <Layers className="size-3.5" aria-hidden />
          {eclate ? 'Assembler' : 'Vue éclatée'}
        </button>
      </div>

      <div className="h-full w-full touch-none">
        <Canvas key={weapon.id} dpr={[1, 2]} camera={{ position: [3.4, 1.4, 4.0], fov: 36 }}>
          <ambientLight intensity={0.9} />
          <directionalLight position={[6, 8, 5]} intensity={1.7} />
          <directionalLight position={[-5, 3, -4]} intensity={0.6} />

          <SceneHero weapon={weapon} eclate={eclate} />

          <OrbitControls
            makeDefault
            enablePan={false}
            enableZoom={false}
            autoRotate
            autoRotateSpeed={1.2}
            minPolarAngle={Math.PI / 4}
            maxPolarAngle={Math.PI / 1.8}
          />
        </Canvas>
      </div>

      {/* Légende basse */}
      <div className="absolute inset-x-4 bottom-3 z-10 flex items-center justify-between text-[11px] text-ink/60">
        <span className="inline-flex items-center gap-1.5">
          <RotateCw className="size-3 text-accent" aria-hidden />
          Glissez pour faire pivoter
        </span>
        {onInspecter && (
          <button
            type="button"
            onClick={() => onInspecter(weapon.id)}
            className="font-medium text-ink underline-offset-4 transition-colors hover:text-accent hover:underline"
          >
            Ouvrir l&apos;inspection complète →
          </button>
        )}
      </div>
    </div>
  );
}
