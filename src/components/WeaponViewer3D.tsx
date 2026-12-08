import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { Canvas, type ThreeEvent } from '@react-three/fiber';
import { Bounds, Grid, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Box,
  Crosshair,
  Layers,
  Minus,
  Plus,
  RotateCcw,
} from 'lucide-react';
import { useTheme } from '../context/useTheme';
import type { Weapon, WeaponPart } from '../types/domain';
import { GlbWeapon } from './viewer/GlbWeapon';
import { ModelErrorBoundary } from './viewer/ModelErrorBoundary';
import { ProceduralWeapon } from './viewer/ProceduralWeapon';
import { useExplodeAnimation } from './viewer/useExplodeAnimation';

/* ---------------------------------------------------------------
   Visualiseur 3D interactif plein cadre + capsule de contrôle.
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

const SEUIL_GLISSEMENT = 4;

/** Remonte la hiérarchie pour retrouver la pièce portant le maillage touché. */
function trouverPiece(objet: THREE.Object3D | null, parMesh: Map<string, WeaponPart>): WeaponPart | undefined {
  let courant: THREE.Object3D | null = objet;
  while (courant) {
    const piece = parMesh.get(courant.name);
    if (piece) return piece;
    courant = courant.parent;
  }
  return undefined;
}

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

  useEffect(() => {
    document.body.style.cursor = meshSurvole ? 'pointer' : 'auto';
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, [meshSurvole]);

  const auSurvol = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    const piece = trouverPiece(e.object, parMesh);
    setMeshSurvole(piece ? piece.meshName : null);
  };

  const finSurvol = () => setMeshSurvole(null);

  const auClic = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > SEUIL_GLISSEMENT) return;
    e.stopPropagation();
    const piece = trouverPiece(e.object, parMesh);
    if (piece) onSelectPart(piece);
  };

  return (
    <Bounds fit clip observe margin={1.45}>
      <group ref={racine} onPointerMove={auSurvol} onPointerOut={finSurvol} onClick={auClic}>
        {children}
      </group>
    </Bounds>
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
  const { theme } = useTheme();
  const { pieces, modelUrl } = weapon;
  const nombrePieces = pieces.length;
  const etape = Math.min(Math.max(currentStep, 0), nombrePieces);

  const controlsRef = useRef<ComponentRef<typeof OrbitControls>>(null);
  const [erreur, setErreur] = useState<{ url: string; message: string } | null>(null);
  const erreurModele = erreur && erreur.url === modelUrl ? erreur.message : null;
  const [manquants, setManquants] = useState<string[]>([]);

  const pieceEtape = etape > 0 ? pieces[etape - 1] : undefined;
  const pieceSelectionnee = pieces.find((p) => p.id === selectedPartId);
  const pieceActive = pieceSelectionnee ?? pieceEtape ?? null;

  const estNuit = theme === 'dark';
  const couleurFond = estNuit ? '#141416' : '#FAFAFA';
  const couleurGrille = estNuit ? '#27272A' : '#E5E5E5';
  const couleurSection = estNuit ? '#3F3F46' : '#D4D4D4';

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

  const ajusterZoom = (facteur: number) => {
    const controls = controlsRef.current;
    if (!controls) return;
    const camera = controls.object;
    const offset = new THREE.Vector3().subVectors(camera.position, controls.target);
    const nouvelleDistance = THREE.MathUtils.clamp(offset.length() * facteur, 1.4, 11);
    offset.setLength(nouvelleDistance);
    camera.position.copy(controls.target).add(offset);
    controls.update();
  };

  const recentrerCamera = () => {
    controlsRef.current?.reset();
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

  const pourcentage = nombrePieces > 0 ? (etape / nombrePieces) * 100 : 0;

  return (
    <div
      tabIndex={0}
      onKeyDown={auClavier}
      aria-label={`Visualiseur 3D de ${weapon.nom}. Flèches gauche et droite pour changer d'étape.`}
      className={`relative h-full w-full overflow-hidden rounded-2xl border border-border-subtle bg-surface outline-none focus-visible:ring-2 focus-visible:ring-accent dark:border-[#27272A] ${className}`}
    >
      <div className="h-full w-full touch-none">
        <Canvas key={weapon.id} dpr={[1, 2]} camera={{ position: [3.5, 1.8, 4.4], fov: 38 }}>
        <color attach="background" args={[couleurFond]} />

        {/* Éclairage studio */}
        <ambientLight intensity={estNuit ? 0.9 : 0.75} />
        <directionalLight position={[5, 8, 5]} intensity={1.7} />
        <directionalLight position={[-4, 3, -3]} intensity={0.6} />

        {modelUrl ? (
          <ModelErrorBoundary
            key={modelUrl}
            fallback={secours}
            onError={(e) => setErreur({ url: modelUrl, message: e.message || 'Fichier illisible.' })}
          >
            <Suspense fallback={null}>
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
          cellColor={couleurGrille}
          sectionColor={couleurSection}
          fadeDistance={18}
          fadeStrength={1.5}
        />

        <OrbitControls
          ref={controlsRef}
          makeDefault
          enableDamping
          dampingFactor={0.08}
          minDistance={1.4}
          maxDistance={11}
          maxPolarAngle={Math.PI / 2 + 0.35}
        />
      </Canvas>
      </div>

      {/* Badge haut gauche : 3D View • 360° Rotation */}
      <div className="pointer-events-none absolute left-3 top-3 z-10 inline-flex items-center gap-1.5 rounded-lg border border-border-subtle bg-paper/90 px-2.5 py-1 text-[11px] font-medium text-ink shadow-xs backdrop-blur-xs sm:left-4 sm:top-4 sm:gap-2 sm:px-3 sm:py-1.5 sm:text-xs dark:border-[#27272A] dark:bg-[#09090B]/90">
        <Box className="size-3.5 text-accent" aria-hidden />
        <span>3D View • 360°</span>
      </div>

      {/* Contrôles discrets caméra / vue éclatée / zoom à droite */}
      <div className="absolute right-3 top-3 z-10 flex flex-col items-end gap-2 sm:right-4 sm:top-4">
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => onStepChange(etape === nombrePieces ? 0 : nombrePieces)}
            className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium shadow-xs backdrop-blur-xs transition-colors sm:px-3 sm:text-xs ${
              etape === nombrePieces && nombrePieces > 0
                ? 'border-accent bg-accent text-white'
                : 'border-border-subtle bg-paper/90 text-ink hover:border-accent hover:text-accent dark:border-[#27272A] dark:bg-[#09090B]/90'
            }`}
          >
            <Layers className="size-3.5" aria-hidden />
            <span className="hidden sm:inline">
              {etape === nombrePieces && nombrePieces > 0 ? 'Vue Assemblée' : 'Vue Éclatée'}
            </span>
          </button>

          <button
            type="button"
            onClick={recentrerCamera}
            aria-label="Recentrer la caméra"
            title="Recentrer la caméra"
            className="flex size-9 items-center justify-center rounded-lg border border-border-subtle bg-paper/90 text-ink shadow-xs backdrop-blur-xs transition-colors hover:border-accent hover:text-accent dark:border-[#27272A] dark:bg-[#09090B]/90"
          >
            <Crosshair className="size-4" aria-hidden />
          </button>
        </div>

        <div className="flex flex-col overflow-hidden rounded-lg border border-border-subtle bg-paper/90 shadow-xs backdrop-blur-xs dark:border-[#27272A] dark:bg-[#09090B]/90">
          <button
            type="button"
            onClick={() => ajusterZoom(0.8)}
            aria-label="Zoom avant"
            title="Zoom avant"
            className="flex size-9 items-center justify-center border-b border-border-subtle text-ink transition-colors hover:text-accent dark:border-[#27272A]"
          >
            <Plus className="size-4" aria-hidden />
          </button>
          <button
            type="button"
            onClick={() => ajusterZoom(1.25)}
            aria-label="Zoom arrière"
            title="Zoom arrière"
            className="flex size-9 items-center justify-center text-ink transition-colors hover:text-accent"
          >
            <Minus className="size-4" aria-hidden />
          </button>
        </div>
      </div>

      {/* Alertes éventuelles de chargement .glb */}
      {(erreurModele || manquants.length > 0) && (
        <div className="absolute left-4 top-16 z-10 flex max-w-xs items-start gap-2 rounded-lg border border-amber-500/40 bg-paper/95 px-3 py-2 text-xs text-ink shadow-xs dark:bg-[#09090B]/95">
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-500" aria-hidden />
          <p>
            {erreurModele
              ? 'Modèle .glb indisponible : géométrie de substitution affichée.'
              : `Maillages non détectés dans le .glb : ${manquants.join(', ')}.`}
          </p>
        </div>
      )}

      {/* Capsule flottante sombre en bas de la scène 3D (compacte sur mobile) */}
      <div className="absolute inset-x-2.5 bottom-3 z-10 flex justify-center sm:inset-x-6 sm:bottom-4">
        <div className="flex w-full max-w-2xl flex-nowrap items-center justify-between gap-2 rounded-2xl border border-white/10 bg-[#141416]/95 px-2.5 py-2.5 text-white shadow-2xl backdrop-blur-md sm:gap-5 sm:px-5 sm:py-3">
          {/* Bouton rond orange : Pièce précédente */}
          <div className="flex shrink-0 flex-col items-center gap-1">
            <button
              type="button"
              onClick={() => onStepChange(etape - 1)}
              disabled={etape === 0}
              aria-label="Pièce précédente"
              className="flex size-10 items-center justify-center rounded-full bg-accent text-white transition-colors hover:bg-accent-dark disabled:cursor-not-allowed disabled:opacity-30 sm:size-9"
            >
              <ArrowLeft className="size-4" aria-hidden />
            </button>
            <span className="hidden text-[10px] text-white/65 sm:block">Pièce précédente</span>
          </div>

          {/* Centre : Étape X / N + barre de progression à points orange */}
          <div className="min-w-0 flex-1 px-1">
            <p className="truncate text-center text-[11px] font-medium text-white sm:text-xs">
              Étape {etape}/{nombrePieces} —{' '}
              <span className="text-accent">
                {pieceActive ? pieceActive.nomPiece : 'Assemblé'}
              </span>
            </p>

            <div className="relative mt-2 flex items-center justify-between">
              {/* Piste grise */}
              <div className="pointer-events-none absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 rounded-full bg-white/15" />
              {/* Piste active orange */}
              <div
                className="pointer-events-none absolute left-0 top-1/2 h-0.5 -translate-y-1/2 rounded-full bg-accent transition-all duration-300"
                style={{ width: `${pourcentage}%` }}
              />

              {pieces.map((piece, index) => {
                const numero = index + 1;
                const atteint = numero <= etape;
                const courant = numero === etape;
                return (
                  <button
                    key={piece.id}
                    type="button"
                    onClick={() => onStepChange(numero)}
                    title={`Étape ${numero} : ${piece.nomPiece}`}
                    aria-label={`Aller à l'étape ${numero} : ${piece.nomPiece}`}
                    className={`relative z-10 rounded-full transition-all ${
                      courant
                        ? 'size-3 bg-accent ring-4 ring-accent/30'
                        : atteint
                          ? 'size-2 bg-accent'
                          : 'size-2 bg-white/30 hover:bg-white/60'
                    }`}
                  />
                );
              })}
            </div>
          </div>

          {/* Bouton rond orange : Pièce suivante */}
          <div className="flex shrink-0 flex-col items-center gap-1">
            <button
              type="button"
              onClick={() => onStepChange(etape + 1)}
              disabled={etape >= nombrePieces}
              aria-label="Pièce suivante"
              className="flex size-10 items-center justify-center rounded-full bg-accent text-white transition-colors hover:bg-accent-dark disabled:cursor-not-allowed disabled:opacity-30 sm:size-9"
            >
              <ArrowRight className="size-4" aria-hidden />
            </button>
            <span className="hidden text-[10px] text-white/65 sm:block">Pièce suivante</span>
          </div>

          {/* Bouton rond : Réinitialiser */}
          <div className="flex shrink-0 flex-col items-center gap-1 border-l border-white/10 pl-2 sm:pl-4">
            <button
              type="button"
              onClick={() => {
                onStepChange(0);
                recentrerCamera();
              }}
              aria-label="Réinitialiser la vue et le démontage"
              className="flex size-10 items-center justify-center rounded-full bg-white text-[#0A0A0A] transition-colors hover:bg-white/85 sm:size-9"
            >
              <RotateCcw className="size-4" aria-hidden />
            </button>
            <span className="hidden text-[10px] text-white/65 sm:block">Réinitialiser</span>
          </div>
        </div>
      </div>
    </div>
  );
}
