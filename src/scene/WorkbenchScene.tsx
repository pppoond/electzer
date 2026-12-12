import { useEffect, useMemo, useRef } from 'react';
import { Grid, OrbitControls } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Bloom, EffectComposer } from '@react-three/postprocessing';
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
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();

  const animatingRef = useRef(false);
  const goalPos = useRef(new THREE.Vector3(...CAMERA_PRESETS.birdseye.pos));
  const goalTarget = useRef(new THREE.Vector3(...CAMERA_PRESETS.birdseye.target));

  useEffect(() => {
    if (cameraTrigger === 0) return;
    const preset = CAMERA_PRESETS[cameraPreset];
    goalPos.current.set(...preset.pos);
    goalTarget.current.set(...preset.target);
    animatingRef.current = true;
  }, [cameraPreset, cameraTrigger]);

  useFrame((_, delta) => {
    if (!animatingRef.current || !controlsRef.current) return;
    const alpha = Math.min(1, delta * 6);
    camera.position.lerp(goalPos.current, alpha);
    controlsRef.current.target.lerp(goalTarget.current, alpha);
    controlsRef.current.update();
    if (camera.position.distanceTo(goalPos.current) < 0.05) {
      animatingRef.current = false;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      minDistance={3.5}
      maxDistance={22}
      maxPolarAngle={Math.PI / 2.15}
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
  return (
    <div className="relative w-full h-full touch-none">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: CAMERA_PRESETS.birdseye.pos, fov: 38, near: 0.1, far: 80 }}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping }}
      >
        <SceneContents />
      </Canvas>
    </div>
  );
}
