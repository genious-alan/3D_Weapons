import { Suspense, useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Canvas, type ThreeEvent } from '@react-three/fiber';
import { Bounds, Grid, Html, OrbitControls } from '@react-three/drei';
import type * as THREE from 'three';
import { AlertTriangle } from 'lucide-react';
import type { Weapon, WeaponPart } from '../types/domain';
import { GlbWeapon } from './viewer/GlbWeapon';
import { ModelErrorBoundary } from './viewer/ModelErrorBoundary';
import { ProceduralWeapon } from './viewer/ProceduralWeapon';
import { useExplodeAnimation } from './viewer/useExplodeAnimation';

/* ---------------------------------------------------------------
   Visualiseur 3D interactif avec cinématique d'éclatement.
   --------------------------------------------------------------- */

export interface WeaponViewer3DProps {
  weapon: Weapon;
  /** 0 = assemblé ; k = les k premières pièces sont éclatées. */
  currentStep: number;
  onStepChange: (etape: number) => void;
  onSelectPart: (piece: WeaponPart) => void;
  /** Pièce sélectionnée (nomenclature) : prioritaire sur la pièce de l'étape. */
  selectedPartId?: string | null;
  className?: string;
}

/** Seuil (px) au-delà duquel un clic est considéré comme une rotation. */
const SEUIL_GLISSEMENT = 4;

/** Remonte la hiérarchie pour retrouver la pièce portant le maillage touché. */
function trouverPiece(objet: THREE.Object3D, parMesh: Map<string, WeaponPart>): WeaponPart | null {
  let courant: THREE.Object3D | null = objet;
  while (courant) {
    const piece = parMesh.get(courant.name);
    if (piece) return piece;
    courant = courant.parent;
  }
  return null;
}

/* ---------------- Assemblage animé ---------------- */

interface AssemblageProps {
  pieces: WeaponPart[];
  etape: number;
  meshActif: string | null;
  onSelectPart: (piece: WeaponPart) => void;
  onResolution: (manquants: string[]) => void;
  children: ReactNode;
}

function Assemblage({ pieces, etape, meshActif, onSelectPart, onResolution, children }: AssemblageProps) {
  const racine = useRef<THREE.Group>(null);
  const [meshSurvole, setMeshSurvole] = useState<string | null>(null);
  const parMesh = useMemo(() => new Map(pieces.map((p) => [p.meshName, p])), [pieces]);

  useExplodeAnimation({ racine, pieces, etape, meshActif, meshSurvole, onResolution });

  // Restaure le curseur si le visualiseur est démonté pendant un survol.
  useEffect(() => () => {
    document.body.style.cursor = 'auto';
  }, []);

  const auSurvol = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    const nom = trouverPiece(e.object, parMesh)?.meshName ?? null;
    if (nom !== meshSurvole) setMeshSurvole(nom);
    document.body.style.cursor = nom ? 'pointer' : 'auto';
  };

  const finSurvol = () => {
    setMeshSurvole(null);
    document.body.style.cursor = 'auto';
  };

  const auClic = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (e.delta > SEUIL_GLISSEMENT) return;
    const piece = trouverPiece(e.object, parMesh);
    if (piece) onSelectPart(piece);
  };

  return (
    <Bounds fit clip observe margin={1.5}>
      <group ref={racine} onPointerMove={auSurvol} onPointerOut={finSurvol} onClick={auClic}>
        {children}
      </group>
    </Bounds>
  );
}

function Chargement() {
  return (
    <Html center>
      <p className="whitespace-nowrap border border-ink bg-paper px-3 py-1.5 text-xs font-medium">
        Chargement du modèle 3D…
      </p>
    </Html>
  );
}

/* ---------------- Composant principal ---------------- */

export function WeaponViewer3D({
  weapon,
  currentStep,
  onStepChange,
  onSelectPart,
  selectedPartId = null,
  className = '',
}: WeaponViewer3DProps) {
  const { pieces, modelUrl } = weapon;
  const nombrePieces = pieces.length;
  const etape = Math.min(Math.max(currentStep, 0), nombrePieces);

  // L'erreur est rattachée à l'URL fautive : elle disparaît si le modèle change.
  const [erreur, setErreur] = useState<{ url: string; message: string } | null>(null);
  const erreurModele = erreur && erreur.url === modelUrl ? erreur.message : null;
  const [manquants, setManquants] = useState<string[]>([]);

  const pieceEtape = etape > 0 ? pieces[etape - 1] : undefined;
  const pieceSelectionnee = pieces.find((p) => p.id === selectedPartId);
  const pieceActive = pieceSelectionnee ?? pieceEtape ?? null;

  const auResolution = useCallback((liste: string[]) => {
    setManquants((precedent) => (precedent.join('|') === liste.join('|') ? precedent : liste));
  }, []);

  const auClavier = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight' && etape < nombrePieces) onStepChange(etape + 1);
    else if (e.key === 'ArrowLeft' && etape > 0) onStepChange(etape - 1);
    else if (e.key === 'Escape' || e.key === 'Home') onStepChange(0);
    else return;
    e.preventDefault();
  };

  const proprietesAssemblage = {
    pieces,
    etape,
    meshActif: pieceActive?.meshName ?? null,
    onSelectPart,
    onResolution: auResolution,
  };

  const secours = (
    <Assemblage {...proprietesAssemblage}>
      <ProceduralWeapon weapon={weapon} />
    </Assemblage>
  );

  return (
    <div
      tabIndex={0}
      onKeyDown={auClavier}
      aria-label={`Visualiseur 3D de ${weapon.nom}. Flèches gauche et droite pour changer d'étape.`}
      className={`relative h-full min-h-[420px] w-full overflow-hidden border border-ink bg-[#FAFAFA] outline-none focus-visible:ring-2 focus-visible:ring-accent ${className}`}
    >
      <Canvas key={weapon.id} dpr={[1, 2]} camera={{ position: [3.5, 2, 4.5], fov: 40 }}>
        <color attach="background" args={['#FAFAFA']} />

        {/* Éclairage studio */}
        <ambientLight intensity={0.7} />
        <directionalLight position={[5, 8, 5]} intensity={1.6} />
        <directionalLight position={[-4, 3, -3]} intensity={0.5} />

        {modelUrl ? (
          <ModelErrorBoundary
            key={modelUrl}
            fallback={secours}
            onError={(e) => setErreur({ url: modelUrl, message: e.message || 'Fichier illisible.' })}
          >
            <Suspense fallback={<Chargement />}>
              <Assemblage {...proprietesAssemblage}>
                <GlbWeapon url={modelUrl} />
              </Assemblage>
            </Suspense>
          </ModelErrorBoundary>
        ) : (
          secours
        )}

        <Grid
          position={[0, -1.75, 0]}
          infiniteGrid
          cellSize={0.25}
          sectionSize={1}
          cellThickness={0.6}
          sectionThickness={1}
          cellColor="#E5E5E5"
          sectionColor="#D4D4D4"
          fadeDistance={18}
          fadeStrength={1.5}
        />

        <OrbitControls
          makeDefault
          enableDamping
          dampingFactor={0.08}
          minDistance={1.2}
          maxDistance={12}
          maxPolarAngle={Math.PI / 2 + 0.35}
        />
      </Canvas>

      {/* Indicateur d'étape */}
      <div className="pointer-events-none absolute left-3 top-3 border border-ink bg-paper px-3 py-2">
        <p className="text-[11px] font-semibold uppercase tracking-widest text-ink/60">
          Étape {etape} / {nombrePieces}
        </p>
        <p className="text-sm font-medium">
          {pieceEtape ? pieceEtape.nomPiece : 'Arme assemblée'}
        </p>
      </div>

      {/* Alertes de chargement */}
      {(erreurModele || manquants.length > 0) && (
        <div className="absolute right-3 top-3 flex max-w-xs gap-2 border border-ink bg-paper px-3 py-2 text-xs">
          <AlertTriangle className="size-4 shrink-0 text-accent-dark" aria-hidden />
          <p>
            {erreurModele
              ? 'Modèle 3D indisponible : affichage d\'une géométrie de substitution.'
              : `Maillages introuvables dans le modèle : ${manquants.join(', ')}.`}
          </p>
        </div>
      )}

      <p className="pointer-events-none absolute bottom-3 left-3 text-[11px] text-ink/50">
        Glisser : rotation · Molette : zoom · Clic : sélectionner · ← → : étapes
      </p>
    </div>
  );
}
