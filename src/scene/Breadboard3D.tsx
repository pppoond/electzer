import { useEffect, useMemo, useRef } from 'react';
import { Text } from '@react-three/drei';
import type { ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import {
  BOARD_COLS,
  getAllHoles,
  getConnectedHoles,
  HOLE_PITCH,
  holeToWorld,
  worldToNearestHole,
} from '../engine/breadboard';
import { useLabStore } from '../store/useLabStore';

const BOARD_WIDTH = (BOARD_COLS + 2.4) * HOLE_PITCH;
const BOARD_DEPTH = 18.2 * HOLE_PITCH;
const BOARD_HEIGHT = 0.22;

export function Breadboard3D() {
  const theme = useLabStore((s) => s.theme);
  const isCute = theme === 'cute';
  const hoveredHole = useLabStore((s) => s.hoveredHole);
  const wireStartHole = useLabStore((s) => s.wireStartHole);
  const demoFocusHole = useLabStore((s) => s.demoFocusHole);
  const setHoveredHole = useLabStore((s) => s.setHoveredHole);
  const handleHoleClick = useLabStore((s) => s.handleHoleClick);
  const setSelectedId = useLabStore((s) => s.setSelectedId);
  const toolMode = useLabStore((s) => s.toolMode);

  const allHoles = useMemo(() => getAllHoles(), []);
  const holeMeshRef = useRef<THREE.InstancedMesh>(null);
  const metalMeshRef = useRef<THREE.InstancedMesh>(null);

  // Position all 420 breadboard socket holes once via InstancedMesh
  useEffect(() => {
    const dummy = new THREE.Object3D();
    if (!holeMeshRef.current || !metalMeshRef.current) return;

    allHoles.forEach((h, i) => {
      const [x, , z] = holeToWorld(h.id, BOARD_HEIGHT);
      dummy.position.set(x, BOARD_HEIGHT + 0.004, z);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      holeMeshRef.current!.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x, BOARD_HEIGHT - 0.015, z);
      dummy.updateMatrix();
      metalMeshRef.current!.setMatrixAt(i, dummy.matrix);
    });
    holeMeshRef.current.instanceMatrix.needsUpdate = true;
    metalMeshRef.current.instanceMatrix.needsUpdate = true;
  }, [allHoles]);

  // Compute connected strip holes for hovered hole so beginners visually see internal metal rails
  const highlightedHoles = useMemo(() => {
    if (!hoveredHole) return [];
    return getConnectedHoles(hoveredHole);
  }, [hoveredHole]);

  const handlePointerMove = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    const nearest = worldToNearestHole(e.point.x, e.point.z);
    setHoveredHole(nearest);
  };

  const handlePointerOut = () => {
    setHoveredHole(null);
  };

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    const nearest = worldToNearestHole(e.point.x, e.point.z);
    if (nearest && (toolMode === 'place' || toolMode === 'wire')) {
      handleHoleClick(nearest);
    } else if (toolMode === 'select') {
      setSelectedId(null);
    }
  };

  const colMarkers = [1, 5, 10, 15, 20, 25, 30];
  const rowLabels = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];

  return (
    <group>
      {/* Outer beveled tray */}
      <mesh position={[0, BOARD_HEIGHT / 2 - 0.02, 0]} receiveShadow castShadow>
        <boxGeometry args={[BOARD_WIDTH + 0.28, BOARD_HEIGHT - 0.02, BOARD_DEPTH + 0.28]} />
        <meshStandardMaterial
          color={isCute ? '#e5dcd0' : '#1e293b'}
          metalness={isCute ? 0.08 : 0.55}
          roughness={isCute ? 0.7 : 0.35}
        />
      </mesh>

      {/* Main breadboard body */}
      <mesh
        position={[0, BOARD_HEIGHT / 2, 0]}
        receiveShadow
        castShadow
        onPointerMove={handlePointerMove}
        onPointerOut={handlePointerOut}
        onClick={handleClick}
      >
        <boxGeometry args={[BOARD_WIDTH, BOARD_HEIGHT, BOARD_DEPTH]} />
        <meshStandardMaterial
          color={isCute ? '#fffdf9' : '#131926'}
          metalness={isCute ? 0.04 : 0.18}
          roughness={isCute ? 0.52 : 0.68}
        />
      </mesh>

      {/* Center IC Ravine groove */}
      <mesh position={[0, BOARD_HEIGHT - 0.02, 0]} receiveShadow>
        <boxGeometry args={[BOARD_WIDTH - 0.2, 0.06, HOLE_PITCH * 1.15]} />
        <meshStandardMaterial color={isCute ? '#f1e9df' : '#0b0f18'} roughness={0.9} />
      </mesh>

      {/* Power Rail Accent Lines (Top + / - and Bottom + / -) */}
      {[
        { z: -8.35 * HOLE_PITCH, color: isCute ? '#fb7185' : '#ef4444' },
        { z: -6.05 * HOLE_PITCH, color: '#38bdf8' },
        { z: 6.05 * HOLE_PITCH, color: isCute ? '#fb7185' : '#ef4444' },
        { z: 8.35 * HOLE_PITCH, color: '#38bdf8' },
      ].map((rail, idx) => (
        <mesh key={idx} position={[0, BOARD_HEIGHT + 0.005, rail.z]}>
          <boxGeometry args={[BOARD_WIDTH - 0.8, 0.006, 0.038]} />
          <meshStandardMaterial
            color={rail.color}
            emissive={rail.color}
            emissiveIntensity={isCute ? 0.15 : 0.65}
            roughness={0.4}
          />
        </mesh>
      ))}

      {/* Instanced 420 square sockets */}
      <instancedMesh ref={holeMeshRef} args={[undefined, undefined, allHoles.length]}>
        <boxGeometry args={[0.17, 0.015, 0.17]} />
        <meshStandardMaterial color={isCute ? '#334155' : '#06080f'} roughness={0.95} />
      </instancedMesh>

      {/* Instanced metallic inner contacts */}
      <instancedMesh ref={metalMeshRef} args={[undefined, undefined, allHoles.length]}>
        <boxGeometry args={[0.11, 0.03, 0.11]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.85} roughness={0.25} />
      </instancedMesh>

      {/* Internal Connected Strip Highlight (teaches breadboard connectivity!) */}
      {highlightedHoles.map((hId) => {
        const [x, , z] = holeToWorld(hId, BOARD_HEIGHT);
        const isPrimary = hId === hoveredHole;
        return (
          <mesh key={hId} position={[x, BOARD_HEIGHT + 0.014, z]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.095, isPrimary ? 0.165 : 0.135, 16]} />
            <meshBasicMaterial
              color={isPrimary ? '#22d3ee' : '#38bdf8'}
              transparent
              opacity={isPrimary ? 0.95 : 0.45}
            />
          </mesh>
        );
      })}

      {/* Wire Start Hole Beacon */}
      {wireStartHole && (() => {
        const [x, , z] = holeToWorld(wireStartHole, BOARD_HEIGHT);
        return (
          <mesh position={[x, BOARD_HEIGHT + 0.02, z]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.11, 0.2, 20]} />
            <meshBasicMaterial color="#facc15" />
          </mesh>
        );
      })()}

      {/* Demo Assembly Focus Beacon */}
      {demoFocusHole && (() => {
        const [x, , z] = holeToWorld(demoFocusHole, BOARD_HEIGHT);
        return (
          <mesh position={[x, BOARD_HEIGHT + 0.025, z]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.16, 0.28, 24]} />
            <meshBasicMaterial color="#f59e0b" transparent opacity={0.9} />
          </mesh>
        );
      })()}

      {/* Silkscreen Column Numbers */}
      {colMarkers.map((col) => {
        const [x] = holeToWorld(`A${col}`, BOARD_HEIGHT);
        return (
          <group key={col}>
            <Text
              position={[x, BOARD_HEIGHT + 0.008, -5.65 * HOLE_PITCH]}
              rotation={[-Math.PI / 2, 0, 0]}
              fontSize={0.18}
              color="#64748b"
              anchorX="center"
              anchorY="middle"
            >
              {String(col)}
            </Text>
            <Text
              position={[x, BOARD_HEIGHT + 0.008, 5.65 * HOLE_PITCH]}
              rotation={[-Math.PI / 2, 0, 0]}
              fontSize={0.18}
              color="#64748b"
              anchorX="center"
              anchorY="middle"
            >
              {String(col)}
            </Text>
          </group>
        );
      })}

      {/* Silkscreen Row Letters (A–J) & Rail +/- */}
      {rowLabels.map((row) => {
        const [, , z] = holeToWorld(`${row}1`, BOARD_HEIGHT);
        return (
          <Text
            key={row}
            position={[-BOARD_WIDTH / 2 + 0.25, BOARD_HEIGHT + 0.008, z]}
            rotation={[-Math.PI / 2, 0, 0]}
            fontSize={0.17}
            color="#64748b"
            anchorX="center"
            anchorY="middle"
          >
            {row}
          </Text>
        );
      })}

      {[
        { hole: 'TP1', text: '+', color: '#f87171' },
        { hole: 'TN1', text: '−', color: '#38bdf8' },
        { hole: 'BP1', text: '+', color: '#f87171' },
        { hole: 'BN1', text: '−', color: '#38bdf8' },
      ].map((m) => {
        const [, , z] = holeToWorld(m.hole, BOARD_HEIGHT);
        return (
          <Text
            key={m.hole}
            position={[-BOARD_WIDTH / 2 + 0.25, BOARD_HEIGHT + 0.008, z]}
            rotation={[-Math.PI / 2, 0, 0]}
            fontSize={0.22}
            color={m.color}
            anchorX="center"
            anchorY="middle"
          >
            {m.text}
          </Text>
        );
      })}
    </group>
  );
}
