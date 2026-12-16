import { useEffect, useMemo, useRef, useState } from 'react';
import { Grid, OrbitControls } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Bloom, EffectComposer } from '@react-three/postprocessing';
import { Hand, Minus, Orbit, Plus, RotateCcw } from 'lucide-react';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { COMPONENT_CATALOG } from '../catalog/components';
import { resolveComponentPinHoles } from '../engine/breadboard';
import { useLabStore, type CameraPreset } from '../store/useLabStore';
import type { PlacedComponent } from '../types/circuit';
import { Breadboard3D } from './Breadboard3D';
import { Component3D } from './Component3D';
import { PreviewWire3D, Wire3D } from './Wire3D';

const CAMERA_PRESETS: Record<CameraPreset, { pos: [number, number, number]; target: [number, number, number] }> = {
  birdseye: { pos: [0, 11.2, 8.2], target: [0, 0.2, 0.3] },
  top: { pos: [0, 14.2, 0.01], target: [0, 0.2, 0] },
  isometric: { pos: [7.5, 6.2, 7.8], target: [0, 0.3, 0] },
};

function CameraRig() {
  const cameraPreset = useLabStore((s) => s.cameraPreset);
  const cameraTrigger = useLabStore((s) => s.cameraTrigger);
  const cameraControlMode = useLabStore((s) => s.cameraControlMode);
  const cameraZoomStep = useLabStore((s) => s.cameraZoomStep);
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();

  const [spaceHeld, setSpaceHeld] = useState(false);
  const pressedArrows = useRef<Set<string>>(new Set());

  const animatingRef = useRef(false);
  const goalPos = useRef(new THREE.Vector3(...CAMERA_PRESETS.birdseye.pos));
  const goalTarget = useRef(new THREE.Vector3(...CAMERA_PRESETS.birdseye.target));

  // Track Spacebar (temporary Hand Pan) & Arrow Keys (free smooth camera pan)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        setSpaceHeld(true);
      } else if (e.key.startsWith('Arrow')) {
        e.preventDefault();
        pressedArrows.current.add(e.key);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        setSpaceHeld(false);
      } else if (e.key.startsWith('Arrow')) {
        pressedArrows.current.delete(e.key);
      }
    };
    const onBlur = () => {
      setSpaceHeld(false);
      pressedArrows.current.clear();
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  useEffect(() => {
    if (cameraTrigger === 0) return;
    const preset = CAMERA_PRESETS[cameraPreset];
    goalPos.current.set(...preset.pos);
    goalTarget.current.set(...preset.target);
    animatingRef.current = true;
  }, [cameraPreset, cameraTrigger]);

  // Handle + / - zoom button clicks smoothly
  useEffect(() => {
    if (cameraZoomStep.seq === 0 || !controlsRef.current) return;
    const target = controlsRef.current.target;
    const offset = camera.position.clone().sub(target);
    const currentDist = offset.length();
    const nextDist = Math.max(2.2, Math.min(32, currentDist + cameraZoomStep.delta));
    offset.setLength(nextDist);
    camera.position.copy(target).add(offset);
    controlsRef.current.update();
  }, [cameraZoomStep, camera]);

  useFrame((_, delta) => {
    if (!controlsRef.current) return;

    // Smooth Arrow-Key free camera panning in screen space
    if (pressedArrows.current.size > 0) {
      animatingRef.current = false;
      const panSpeed = delta * 8.5;
      const right = new THREE.Vector3();
      const up = new THREE.Vector3();
      camera.matrix.extractBasis(right, up, new THREE.Vector3());

      const move = new THREE.Vector3();
      if (pressedArrows.current.has('ArrowLeft')) move.addScaledVector(right, -panSpeed);
      if (pressedArrows.current.has('ArrowRight')) move.addScaledVector(right, panSpeed);
      if (pressedArrows.current.has('ArrowUp')) move.addScaledVector(up, panSpeed);
      if (pressedArrows.current.has('ArrowDown')) move.addScaledVector(up, -panSpeed);

      camera.position.add(move);
      controlsRef.current.target.add(move);
      controlsRef.current.update();
    }

    if (!animatingRef.current) return;
    const alpha = Math.min(1, delta * 6);
    camera.position.lerp(goalPos.current, alpha);
    controlsRef.current.target.lerp(goalTarget.current, alpha);
    controlsRef.current.update();
    if (camera.position.distanceTo(goalPos.current) < 0.05) {
      animatingRef.current = false;
    }
  });

  const isPanPrimary = cameraControlMode === 'pan' || spaceHeld;

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      enablePan
      screenSpacePanning
      panSpeed={1.25}
      rotateSpeed={0.85}
      zoomSpeed={1.05}
      minDistance={2.2}
      maxDistance={32}
      maxPolarAngle={Math.PI / 2.08}
      mouseButtons={{
        LEFT: isPanPrimary ? THREE.MOUSE.PAN : THREE.MOUSE.ROTATE,
        MIDDLE: THREE.MOUSE.PAN,
        RIGHT: isPanPrimary ? THREE.MOUSE.ROTATE : THREE.MOUSE.PAN,
      }}
      touches={{
        ONE: isPanPrimary ? THREE.TOUCH.PAN : THREE.TOUCH.ROTATE,
        TWO: THREE.TOUCH.DOLLY_PAN,
      }}
      onStart={() => {
        animatingRef.current = false;
      }}
    />
  );
}

/** Steps capacitor RC transient simulation cleanly at ~20Hz when capacitors exist */
function TransientTicker() {
  const stepTransient = useLabStore((s) => s.stepTransient);
  const accum = useRef(0);
  useFrame((_, delta) => {
    accum.current += delta;
    if (accum.current >= 0.05) {
      stepTransient(accum.current);
      accum.current = 0;
    }
  });
  return null;
}

function SceneContents() {
  const theme = useLabStore((s) => s.theme);
  const isCute = theme === 'cute';
  const components = useLabStore((s) => s.components);
  const wires = useLabStore((s) => s.wires);
  const simulation = useLabStore((s) => s.simulation);
  const selectedId = useLabStore((s) => s.selectedId);
  const toolMode = useLabStore((s) => s.toolMode);
  const placingType = useLabStore((s) => s.placingType);
  const placingRotation = useLabStore((s) => s.placingRotation);
  const hoveredHole = useLabStore((s) => s.hoveredHole);
  const wireStartHole = useLabStore((s) => s.wireStartHole);
  const wireColor = useLabStore((s) => s.wireColor);

  const ghostComponent = useMemo<PlacedComponent | null>(() => {
    if (toolMode !== 'place' || !placingType || !hoveredHole) return null;
    const spec = COMPONENT_CATALOG[placingType];
    return {
      id: '__ghost__',
      type: placingType,
      designator: spec.refPrefix,
      anchorHole: hoveredHole,
      rotation: placingRotation,
      params: spec.defaultParams,
    };
  }, [toolMode, placingType, hoveredHole, placingRotation]);

  const isGhostValid = useMemo(() => {
    if (!ghostComponent) return false;
    return Boolean(
      resolveComponentPinHoles(
        ghostComponent.type,
        ghostComponent.anchorHole,
        ghostComponent.rotation
      )
    );
  }, [ghostComponent]);

  return (
    <>
      <color attach="background" args={[isCute ? '#f6f1ea' : '#090d16']} />
      <fog attach="fog" args={[isCute ? '#f6f1ea' : '#090d16', 20, 38]} />

      {/* Studio 3-Point Lighting (Cozy Daylight vs Dark Engineering) */}
      <ambientLight intensity={isCute ? 1.15 : 0.62} color={isCute ? '#fffdf9' : '#cbd5e1'} />
      <directionalLight
        position={[8, 14, 7]}
        intensity={isCute ? 1.45 : 1.35}
        color={isCute ? '#fffaf2' : '#f8fafc'}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-near={1}
        shadow-camera-far={30}
        shadow-camera-left={-10}
        shadow-camera-right={10}
        shadow-camera-top={10}
        shadow-camera-bottom={-10}
      />
      <directionalLight
        position={[-9, 8, -6]}
        intensity={isCute ? 0.55 : 0.55}
        color={isCute ? '#bae6fd' : '#38bdf8'}
      />
      <pointLight
        position={[0, 6, -5]}
        intensity={isCute ? 0.25 : 0.4}
        color={isCute ? '#fbcfe8' : '#6366f1'}
      />

      {/* Engineering Desk Surface */}
      <mesh position={[0, -0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[60, 60]} />
        <meshStandardMaterial
          color={isCute ? '#f3ece2' : '#0b101b'}
          roughness={0.94}
          metalness={isCute ? 0.02 : 0.1}
        />
      </mesh>
      <Grid
        position={[0, 0.002, 0]}
        args={[36, 36]}
        cellSize={0.44}
        cellThickness={0.5}
        cellColor={isCute ? '#e5dcd0' : '#132035'}
        sectionSize={2.2}
        sectionThickness={1}
        sectionColor={isCute ? '#d5c7b6' : '#1e3a5f'}
        fadeDistance={24}
        fadeStrength={1.2}
      />

      {/* Main 3D Breadboard */}
      <Breadboard3D />

      {/* Placed Electronic Components */}
      {components.map((comp) => (
        <Component3D
          key={comp.id}
          component={comp}
          simState={simulation.componentStates[comp.id]}
          isSelected={selectedId === comp.id}
        />
      ))}

      {/* Translucent 3D Ghost Preview while Placing */}
      {ghostComponent && (
        <Component3D
          component={ghostComponent}
          isSelected={false}
          isGhost
          isValidGhost={isGhostValid}
        />
      )}

      {/* Placed Jumper Wires + Current Flow Particles */}
      {wires.map((w) => (
        <Wire3D
          key={w.id}
          wire={w}
          current={simulation.wireCurrents[w.id] ?? 0}
          isSelected={selectedId === w.id}
        />
      ))}

      {/* Live Preview Wire while Routing */}
      {toolMode === 'wire' && wireStartHole && hoveredHole && (
        <PreviewWire3D fromHole={wireStartHole} toHole={hoveredHole} color={wireColor} />
      )}

      <CameraRig />
      <TransientTicker />

      {/* Selective Bloom for Glowing LEDs & Current Particles */}
      <EffectComposer>
        <Bloom
          luminanceThreshold={isCute ? 1.2 : 1.05}
          mipmapBlur
          intensity={isCute ? 0.35 : 0.65}
          radius={0.5}
        />
      </EffectComposer>
    </>
  );
}

export function WorkbenchScene() {
  const cameraControlMode = useLabStore((s) => s.cameraControlMode);
  const setCameraControlMode = useLabStore((s) => s.setCameraControlMode);
  const zoomCamera = useLabStore((s) => s.zoomCamera);
  const setCameraPreset = useLabStore((s) => s.setCameraPreset);

  return (
    <div
      className={`relative w-full h-full touch-none ${
        cameraControlMode === 'pan' ? 'cursor-grab active:cursor-grabbing' : ''
      }`}
    >
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: CAMERA_PRESETS.birdseye.pos, fov: 38, near: 0.1, far: 80 }}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping }}
      >
        <SceneContents />
      </Canvas>

      {/* Floating Free Camera Control Pad (Bottom-Right on Desktop, Raised Right-Side Pill on Mobile) */}
      <div className="absolute bottom-[calc(8.25rem+env(safe-area-inset-bottom))] lg:bottom-4 right-2.5 lg:right-3 z-20 flex flex-col items-end gap-1.5">
        <div className="studio-panel rounded-2xl p-1 lg:p-1.5 flex flex-col lg:flex-row items-center gap-1 shadow-lg">
          <button
            onClick={() => setCameraControlMode('orbit')}
            className={`flex items-center gap-1 px-2 lg:px-2.5 py-1.5 rounded-xl text-[11px] font-medium whitespace-nowrap transition ${
              cameraControlMode === 'orbit'
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-400/40'
                : 'text-slate-400 hover:text-slate-200'
            }`}
            title="คลิกซ้ายเพื่อหมุนมุมมอง (คลิกขวาหรือ Space+ลาก เพื่อเลื่อนฉาก)"
          >
            <Orbit className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">หมุน</span>
          </button>

          <button
            onClick={() => setCameraControlMode('pan')}
            className={`flex items-center gap-1 px-2 lg:px-2.5 py-1.5 rounded-xl text-[11px] font-medium whitespace-nowrap transition ${
              cameraControlMode === 'pan'
                ? 'bg-amber-500/20 text-amber-300 border border-amber-400/40'
                : 'text-slate-400 hover:text-slate-200'
            }`}
            title="คลิกซ้าย/นิ้วลากเพื่อเลื่อนฉากหลบ UI ได้อิสระ"
          >
            <Hand className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">เลื่อนฉาก</span>
          </button>

          <div className="hidden lg:block w-px h-5 bg-slate-700/50 mx-0.5" />

          <button
            onClick={() => zoomCamera(-2)}
            className="hidden sm:flex p-1.5 rounded-lg text-slate-300 hover:bg-slate-800/70 hover:text-cyan-300 transition"
            title="ซูมเข้า"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => zoomCamera(2)}
            className="hidden sm:flex p-1.5 rounded-lg text-slate-300 hover:bg-slate-800/70 hover:text-cyan-300 transition"
            title="ซูมออก"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setCameraPreset('birdseye')}
            className="p-1.5 rounded-lg text-slate-300 hover:bg-slate-800/70 hover:text-cyan-300 transition"
            title="รีเซ็ตกลับมุม Bird's-Eye"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="hidden lg:block text-[10px] text-slate-400 bg-slate-950/70 px-2.5 py-1 rounded-full border border-slate-800/80">
          คลิกขวา / <kbd className="font-mono text-cyan-400">Space</kbd>+ลาก หรือปุ่มลูกศร เพื่อเลื่อนฉากอิสระ
        </div>
      </div>
    </div>
  );
}
