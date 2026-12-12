import { useMemo, useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { holeToWorld } from '../engine/breadboard';
import { useLabStore } from '../store/useLabStore';
import type { WireConnection } from '../types/circuit';

const BOARD_Y = 0.22;

function buildWireCurve(fromHole: string, toHole: string): THREE.CatmullRomCurve3 {
  const start = new THREE.Vector3(...holeToWorld(fromHole, BOARD_Y + 0.02));
  const end = new THREE.Vector3(...holeToWorld(toHole, BOARD_Y + 0.02));
  const dist = start.distanceTo(end);
  const archHeight = Math.min(1.45, Math.max(0.45, dist * 0.26));

  const p1 = start.clone().add(new THREE.Vector3(0, archHeight * 0.65, 0));
  const mid = start
    .clone()
    .lerp(end, 0.5)
    .add(new THREE.Vector3(0, archHeight, 0));
  const p3 = end.clone().add(new THREE.Vector3(0, archHeight * 0.65, 0));

  return new THREE.CatmullRomCurve3([start, p1, mid, p3, end]);
}

export function Wire3D({
  wire,
  current,
  isSelected,
}: {
  wire: WireConnection;
  current: number;
  isSelected: boolean;
}) {
  const setSelectedId = useLabStore((s) => s.setSelectedId);
  const toolMode = useLabStore((s) => s.toolMode);
  const showCurrentFlow = useLabStore((s) => s.showCurrentFlow);
  const flowDirection = useLabStore((s) => s.flowDirection);

  const curve = useMemo(() => buildWireCurve(wire.fromHole, wire.toHole), [wire.fromHole, wire.toHole]);
  const tubeGeo = useMemo(() => new THREE.TubeGeometry(curve, 28, isSelected ? 0.052 : 0.04, 10, false), [curve, isSelected]);

  const startPos = useMemo(() => holeToWorld(wire.fromHole, BOARD_Y), [wire.fromHole]);
  const endPos = useMemo(() => holeToWorld(wire.toHole, BOARD_Y), [wire.toHole]);

  // Animated current-flow beads along the wire curve + drop-in mount animation
  const particleCount = 4;
  const particleRefs = useRef<(THREE.Mesh | null)[]>([]);
  const progressRef = useRef(0);
  const dropGroupRef = useRef<THREE.Group>(null);
  const dropProgressRef = useRef(0);

  const absCurrent = Math.abs(current);
  const isActive = showCurrentFlow && absCurrent > 1e-4;

  useFrame((_, delta) => {
    if (dropGroupRef.current && dropProgressRef.current < 1) {
      dropProgressRef.current = Math.min(1, dropProgressRef.current + delta * 3.6);
      const ease = 1 - Math.pow(1 - dropProgressRef.current, 3);
      dropGroupRef.current.position.y = (1 - ease) * 0.9;
    }
    if (!isActive) return;
    const speed = Math.min(2.2, 0.25 + Math.log10(1 + absCurrent * 1000) * 0.75);
    const dirSign = (current >= 0 ? 1 : -1) * (flowDirection === 'conventional' ? 1 : -1);
    progressRef.current = (progressRef.current + delta * speed * dirSign + 10) % 1;

    for (let i = 0; i < particleCount; i++) {
      const mesh = particleRefs.current[i];
      if (!mesh) continue;
      const t = (progressRef.current + i / particleCount) % 1;
      const pos = curve.getPointAt(t);
      mesh.position.copy(pos);
    }
  });

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    if (toolMode !== 'select') return;
    e.stopPropagation();
    setSelectedId(wire.id);
  };

  return (
    <group ref={dropGroupRef}>
      {/* Metallic Pin Plugs */}
      <mesh position={[startPos[0], BOARD_Y + 0.05, startPos[2]]}>
        <cylinderGeometry args={[0.048, 0.048, 0.14, 10]} />
        <meshStandardMaterial color="#1e293b" roughness={0.4} />
      </mesh>
      <mesh position={[endPos[0], BOARD_Y + 0.05, endPos[2]]}>
        <cylinderGeometry args={[0.048, 0.048, 0.14, 10]} />
        <meshStandardMaterial color="#1e293b" roughness={0.4} />
      </mesh>

      {/* Main Insulated Wire Tube */}
      <mesh geometry={tubeGeo} onClick={handleClick} castShadow>
        <meshStandardMaterial
          color={wire.color}
          emissive={isSelected ? '#38bdf8' : '#000000'}
          emissiveIntensity={isSelected ? 0.9 : 0}
          roughness={0.42}
          metalness={0.12}
        />
      </mesh>

      {/* Glowing Current Flow Particles */}
      {isActive &&
        Array.from({ length: particleCount }).map((_, idx) => (
          <mesh
            key={idx}
            ref={(el) => {
              particleRefs.current[idx] = el;
            }}
          >
            <sphereGeometry args={[0.062, 10, 10]} />
            <meshStandardMaterial
              color={flowDirection === 'conventional' ? '#38bdf8' : '#facc15'}
              emissive={flowDirection === 'conventional' ? '#22d3ee' : '#facc15'}
              emissiveIntensity={2.8}
            />
          </mesh>
        ))}
    </group>
  );
}

/** Translucent live preview wire while routing from hole A to hovered hole B */
export function PreviewWire3D({
  fromHole,
  toHole,
  color,
}: {
  fromHole: string;
  toHole: string;
  color: string;
}) {
  const tubeGeo = useMemo(() => {
    if (fromHole === toHole) return null;
    const curve = buildWireCurve(fromHole, toHole);
    return new THREE.TubeGeometry(curve, 24, 0.038, 8, false);
  }, [fromHole, toHole]);

  if (!tubeGeo) return null;

  return (
    <mesh geometry={tubeGeo}>
      <meshStandardMaterial color={color} transparent opacity={0.65} emissive={color} emissiveIntensity={0.4} />
    </mesh>
  );
}
