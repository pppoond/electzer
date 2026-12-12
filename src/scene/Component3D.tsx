import { useMemo, useRef } from 'react';
import { Text } from '@react-three/drei';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { getResistorColorBands, LED_SPECS } from '../catalog/components';
import { holeToWorld, resolveComponentPinHoles } from '../engine/breadboard';
import { useLabStore } from '../store/useLabStore';
import type { ComponentSimState, LedColor, PlacedComponent } from '../types/circuit';

const BOARD_Y = 0.22;

interface Component3DProps {
  component: PlacedComponent;
  simState?: ComponentSimState;
  isSelected: boolean;
  isGhost?: boolean;
  isValidGhost?: boolean;
}

/** Helper to render a metallic pin lead from breadboard hole up to a local body height */
function PinLead({
  worldPos,
  height = 0.35,
  color = '#cbd5e1',
}: {
  worldPos: [number, number, number];
  height?: number;
  color?: string;
}) {
  return (
    <mesh position={[worldPos[0], BOARD_Y + height / 2 - 0.02, worldPos[2]]} castShadow>
      <cylinderGeometry args={[0.022, 0.022, height + 0.04, 8]} />
      <meshStandardMaterial color={color} metalness={0.85} roughness={0.2} />
    </mesh>
  );
}

export function Component3D({
  component,
  simState,
  isSelected,
  isGhost = false,
  isValidGhost = true,
}: Component3DProps) {
  const setSelectedId = useLabStore((s) => s.setSelectedId);
  const toggleInteractiveComponent = useLabStore((s) => s.toggleInteractiveComponent);
  const toolMode = useLabStore((s) => s.toolMode);
  const pulseRef = useRef<THREE.Mesh>(null);
  const dropGroupRef = useRef<THREE.Group>(null);
  const dropProgressRef = useRef(isGhost ? 1 : 0);

  const pinWorldPositions = useMemo(() => {
    const pinHoles = resolveComponentPinHoles(
      component.type,
      component.anchorHole,
      component.rotation
    );
    if (!pinHoles) return null;
    const out: Record<string, [number, number, number]> = {};
    for (const [k, holeId] of Object.entries(pinHoles)) {
      out[k] = holeToWorld(holeId, BOARD_Y);
    }
    return out;
  }, [component.type, component.anchorHole, component.rotation]);

  useFrame(({ clock }, delta) => {
    if (dropGroupRef.current && dropProgressRef.current < 1) {
      dropProgressRef.current = Math.min(1, dropProgressRef.current + delta * 3.2);
      // Smooth spring ease-out drop from above onto the breadboard
      const t = dropProgressRef.current;
      const easeOutBack = 1 - Math.pow(1 - t, 3);
      dropGroupRef.current.position.y = (1 - easeOutBack) * 1.35;
      const s = 0.75 + 0.25 * easeOutBack;
      dropGroupRef.current.scale.setScalar(s);
    }
    if (pulseRef.current && simState?.isBuzzing) {
      const t = (clock.getElapsedTime() * 3.2) % 1;
      pulseRef.current.scale.setScalar(1 + t * 1.6);
      const mat = pulseRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = (1 - t) * 0.7;
    }
  });

  if (!pinWorldPositions) return null;

  const pinCoords = Object.values(pinWorldPositions);
  const centerX = pinCoords.reduce((acc, p) => acc + p[0], 0) / pinCoords.length;
  const centerZ = pinCoords.reduce((acc, p) => acc + p[2], 0) / pinCoords.length;

  // Angle between first pin and last pin for horizontal/vertical alignment
  const firstPin = pinCoords[0];
  const lastPin = pinCoords[pinCoords.length - 1];
  const spanDx = lastPin[0] - firstPin[0];
  const spanDz = lastPin[2] - firstPin[2];
  const spanLen = Math.hypot(spanDx, spanDz);
  const yaw = -Math.atan2(spanDz, spanDx);

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    if (isGhost) return;
    if (toolMode !== 'select') return;
    e.stopPropagation();
    setSelectedId(component.id);
    if (component.type === 'switch' || component.type === 'button') {
      toggleInteractiveComponent(component.id);
    }
  };

  const ghostOpacity = isGhost ? 0.55 : 1;
  const ghostTint = isGhost ? (isValidGhost ? '#22d3ee' : '#ef4444') : undefined;

  return (
    <group ref={dropGroupRef} onClick={handleClick}>
      {/* Selection Halo on Breadboard */}
      {isSelected && !isGhost && (
        <mesh position={[centerX, BOARD_Y + 0.018, centerZ]} rotation={[-Math.PI / 2, 0, yaw]}>
          <planeGeometry args={[Math.max(0.6, spanLen + 0.45), 0.65]} />
          <meshBasicMaterial color="#38bdf8" transparent opacity={0.22} />
        </mesh>
      )}

      {/* Designator floating micro-label when selected */}
      {isSelected && !isGhost && (
        <Text
          position={[centerX, BOARD_Y + 1.05, centerZ]}
          fontSize={0.22}
          color="#38bdf8"
          anchorX="center"
          anchorY="middle"
          outlineWidth={0.02}
          outlineColor="#0b0f17"
        >
          {component.designator}
        </Text>
      )}

      {/* === 1. POWER SUPPLY === */}
      {component.type === 'power_supply' && (
        <group>
          <PinLead worldPos={pinWorldPositions.vcc} height={0.24} color="#f87171" />
          <PinLead worldPos={pinWorldPositions.gnd} height={0.24} color="#38bdf8" />
          <group position={[centerX, BOARD_Y + 0.36, centerZ]} rotation={[0, yaw, 0]}>
            <mesh castShadow receiveShadow>
              <boxGeometry args={[0.85, 0.38, 0.72]} />
              <meshStandardMaterial
                color={ghostTint ?? '#1e293b'}
                metalness={0.4}
                roughness={0.35}
                transparent={isGhost}
                opacity={ghostOpacity}
              />
            </mesh>
            {/* OLED Voltage Display Screen */}
            <mesh position={[0, 0.195, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.66, 0.44]} />
              <meshBasicMaterial color="#020617" />
            </mesh>
            <Text
              position={[0, 0.205, 0]}
              rotation={[-Math.PI / 2, 0, 0]}
              fontSize={0.2}
              color="#22d3ee"
              anchorX="center"
              anchorY="middle"
            >
              {`${Number(component.params.voltage ?? 5).toFixed(1)}V`}
            </Text>
            {/* Glowing Status LED */}
            <mesh position={[0.32, 0.21, -0.24]}>
              <sphereGeometry args={[0.045, 12, 12]} />
              <meshStandardMaterial color="#22c55e" emissive="#22c55e" emissiveIntensity={2.2} />
            </mesh>
          </group>
        </group>
      )}

      {/* === 2. RESISTOR === */}
      {component.type === 'resistor' && (() => {
        const bands = getResistorColorBands(Number(component.params.resistance ?? 220));
        const overheat = Boolean(simState?.isBurnedOut);
        const bodyLen = Math.min(0.75, spanLen * 0.62);
        return (
          <group>
            <PinLead worldPos={pinWorldPositions.p1} height={0.28} />
            <PinLead worldPos={pinWorldPositions.p2} height={0.28} />
            {/* Horizontal connecting wire across top */}
            <mesh position={[centerX, BOARD_Y + 0.28, centerZ]} rotation={[0, yaw, Math.PI / 2]}>
              <cylinderGeometry args={[0.02, 0.02, spanLen, 8]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.2} />
            </mesh>
            {/* Ceramic Resistor Body */}
            <group position={[centerX, BOARD_Y + 0.28, centerZ]} rotation={[0, yaw, Math.PI / 2]}>
              <mesh castShadow>
                <cylinderGeometry args={[0.115, 0.115, bodyLen, 16]} />
                <meshStandardMaterial
                  color={ghostTint ?? (overheat ? '#7f1d1d' : '#d6b485')}
                  emissive={overheat ? '#ef4444' : '#000000'}
                  emissiveIntensity={overheat ? 1.5 : 0}
                  roughness={0.55}
                  transparent={isGhost}
                  opacity={ghostOpacity}
                />
              </mesh>
              {/* 4 Color-Code Bands */}
              {!isGhost &&
                bands.map((hex, i) => (
                  <mesh key={i} position={[0, -bodyLen * 0.3 + i * (bodyLen * 0.2), 0]}>
                    <cylinderGeometry args={[0.12, 0.12, 0.055, 16]} />
                    <meshStandardMaterial color={hex} roughness={0.4} />
                  </mesh>
                ))}
            </group>
          </group>
        );
      })()}

      {/* === 3. LED === */}
      {component.type === 'led' && (() => {
        const colorKey = (component.params.color as LedColor) ?? 'red';
        const spec = LED_SPECS[colorKey] ?? LED_SPECS.red;
        const brightness = simState?.brightness ?? 0;
        const burned = Boolean(simState?.isBurnedOut);
        const activeGlow = !isGhost && !burned && brightness > 0.02;

        return (
          <group>
            <PinLead worldPos={pinWorldPositions.anode} height={0.34} color="#e2e8f0" />
            <PinLead worldPos={pinWorldPositions.cathode} height={0.34} color="#94a3b8" />
            <group position={[centerX, BOARD_Y + 0.42, centerZ]} rotation={[0, yaw, 0]}>
              {/* Base Collar */}
              <mesh position={[0, -0.06, 0]} castShadow>
                <cylinderGeometry args={[0.19, 0.2, 0.09, 20]} />
                <meshStandardMaterial
                  color={ghostTint ?? (burned ? '#1f2937' : spec.hex)}
                  roughness={0.25}
                  transparent
                  opacity={isGhost ? ghostOpacity : 0.85}
                />
              </mesh>
              {/* Epoxy Cylinder + Dome */}
              <mesh position={[0, 0.12, 0]} castShadow>
                <cylinderGeometry args={[0.165, 0.165, 0.28, 20]} />
                <meshStandardMaterial
                  color={ghostTint ?? (burned ? '#111827' : spec.hex)}
                  emissive={activeGlow ? spec.glowHex : '#000000'}
                  emissiveIntensity={activeGlow ? 0.8 + brightness * 2.8 : 0}
                  roughness={0.15}
                  metalness={0.05}
                  transparent
                  opacity={isGhost ? ghostOpacity : burned ? 0.9 : 0.78}
                />
              </mesh>
              <mesh position={[0, 0.26, 0]}>
                <sphereGeometry args={[0.165, 20, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
                <meshStandardMaterial
                  color={ghostTint ?? (burned ? '#111827' : spec.hex)}
                  emissive={activeGlow ? spec.glowHex : '#000000'}
                  emissiveIntensity={activeGlow ? 1.0 + brightness * 3.2 : 0}
                  roughness={0.1}
                  transparent
                  opacity={isGhost ? ghostOpacity : burned ? 0.9 : 0.82}
                />
              </mesh>
              {/* Real local light spill onto dark breadboard */}
              {activeGlow && (
                <pointLight
                  position={[0, 0.35, 0]}
                  color={spec.glowHex}
                  intensity={brightness * 2.2}
                  distance={2.8}
                  decay={2}
                />
              )}
              {/* Burnout warning halo */}
              {burned && !isGhost && (
                <mesh position={[0, 0.45, 0]}>
                  <octahedronGeometry args={[0.1, 0]} />
                  <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={2} />
                </mesh>
              )}
            </group>
          </group>
        );
      })()}

      {/* === 4. PUSH BUTTON === */}
      {component.type === 'button' && (() => {
        const pressed = Boolean(component.params.pressed);
        return (
          <group>
            <PinLead worldPos={pinWorldPositions.p1} height={0.18} />
            <PinLead worldPos={pinWorldPositions.p2} height={0.18} />
            <group position={[centerX, BOARD_Y + 0.16, centerZ]} rotation={[0, yaw, 0]}>
              <mesh castShadow>
                <boxGeometry args={[0.62, 0.2, 0.56]} />
                <meshStandardMaterial
                  color={ghostTint ?? '#1e293b'}
                  roughness={0.5}
                  transparent={isGhost}
                  opacity={ghostOpacity}
                />
              </mesh>
              {/* Metallic corner rivets */}
              <mesh position={[0, 0.11, 0]}>
                <boxGeometry args={[0.52, 0.03, 0.46]} />
                <meshStandardMaterial color="#94a3b8" metalness={0.8} roughness={0.25} />
              </mesh>
              {/* Interactive Plunger */}
              <mesh position={[0, pressed ? 0.15 : 0.21, 0]} castShadow>
                <cylinderGeometry args={[0.16, 0.16, 0.14, 20]} />
                <meshStandardMaterial
                  color={pressed ? '#22d3ee' : '#ef4444'}
                  emissive={pressed ? '#06b6d4' : '#000000'}
                  emissiveIntensity={pressed ? 1.4 : 0}
                  roughness={0.35}
                />
              </mesh>
            </group>
          </group>
        );
      })()}

      {/* === 5. SLIDE SWITCH === */}
      {component.type === 'switch' && (() => {
        const closed = Boolean(component.params.closed);
        return (
          <group>
            <PinLead worldPos={pinWorldPositions.p1} height={0.18} />
            <PinLead worldPos={pinWorldPositions.p2} height={0.18} />
            <group position={[centerX, BOARD_Y + 0.18, centerZ]} rotation={[0, yaw, 0]}>
              <mesh castShadow>
                <boxGeometry args={[0.82, 0.24, 0.36]} />
                <meshStandardMaterial
                  color={ghostTint ?? '#0f172a'}
                  roughness={0.45}
                  metalness={0.3}
                  transparent={isGhost}
                  opacity={ghostOpacity}
                />
              </mesh>
              {/* Sliding Knob */}
              <mesh position={[closed ? 0.18 : -0.18, 0.18, 0]} castShadow>
                <boxGeometry args={[0.22, 0.18, 0.24]} />
                <meshStandardMaterial
                  color={closed ? '#22d3ee' : '#64748b'}
                  emissive={closed ? '#06b6d4' : '#000000'}
                  emissiveIntensity={closed ? 1.3 : 0}
                  roughness={0.3}
                />
              </mesh>
            </group>
          </group>
        );
      })()}

      {/* === 6. POTENTIOMETER === */}
      {component.type === 'potentiometer' && (() => {
        const pos = Number(component.params.position ?? 0.5);
        const knobAngle = (0.5 - pos) * Math.PI * 1.5;
        return (
          <group>
            <PinLead worldPos={pinWorldPositions.left} height={0.2} />
            <PinLead worldPos={pinWorldPositions.wiper} height={0.2} />
            <PinLead worldPos={pinWorldPositions.right} height={0.2} />
            <group position={[centerX, BOARD_Y + 0.24, centerZ]} rotation={[0, yaw, 0]}>
              <mesh castShadow>
                <boxGeometry args={[0.92, 0.3, 0.62]} />
                <meshStandardMaterial
                  color={ghostTint ?? '#1d4ed8'}
                  roughness={0.4}
                  transparent={isGhost}
                  opacity={ghostOpacity}
                />
              </mesh>
              {/* Rotating Dial */}
              <group position={[0, 0.21, 0]} rotation={[0, knobAngle, 0]}>
                <mesh castShadow>
                  <cylinderGeometry args={[0.24, 0.26, 0.18, 24]} />
                  <meshStandardMaterial color="#e2e8f0" roughness={0.35} />
                </mesh>
                <mesh position={[0, 0.095, -0.1]}>
                  <boxGeometry args={[0.05, 0.02, 0.18]} />
                  <meshStandardMaterial color="#0284c7" emissive="#38bdf8" emissiveIntensity={1.2} />
                </mesh>
              </group>
            </group>
          </group>
        );
      })()}

      {/* === 7. CAPACITOR === */}
      {component.type === 'capacitor' && (
        <group>
          <PinLead worldPos={pinWorldPositions.pos} height={0.22} color="#e2e8f0" />
          <PinLead worldPos={pinWorldPositions.neg} height={0.22} color="#94a3b8" />
          <group position={[centerX, BOARD_Y + 0.44, centerZ]} rotation={[0, yaw, 0]}>
            {/* Cylindrical Electrolytic Can */}
            <mesh castShadow>
              <cylinderGeometry args={[0.22, 0.22, 0.52, 24]} />
              <meshStandardMaterial
                color={ghostTint ?? '#1e3a8a'}
                metalness={0.3}
                roughness={0.35}
                transparent={isGhost}
                opacity={ghostOpacity}
              />
            </mesh>
            {/* Silver Top Vent */}
            <mesh position={[0, 0.265, 0]}>
              <cylinderGeometry args={[0.2, 0.2, 0.02, 24]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.2} />
            </mesh>
            {/* White Cathode (-) Stripe on right side */}
            <mesh position={[0.19, 0, 0]}>
              <boxGeometry args={[0.07, 0.48, 0.12]} />
              <meshStandardMaterial color="#e2e8f0" roughness={0.5} />
            </mesh>
          </group>
        </group>
      )}

      {/* === 8. NPN TRANSISTOR (TO-92) === */}
      {component.type === 'npn_transistor' && (() => {
        const active =
          simState?.transistorMode === 'saturation' || simState?.transistorMode === 'active';
        return (
          <group>
            <PinLead worldPos={pinWorldPositions.emitter} height={0.24} />
            <PinLead worldPos={pinWorldPositions.base} height={0.24} />
            <PinLead worldPos={pinWorldPositions.collector} height={0.24} />
            <group position={[centerX, BOARD_Y + 0.4, centerZ]} rotation={[0, yaw, 0]}>
              <mesh castShadow>
                <cylinderGeometry args={[0.22, 0.22, 0.36, 18, 1, false, 0, Math.PI]} />
                <meshStandardMaterial
                  color={ghostTint ?? '#111827'}
                  roughness={0.55}
                  transparent={isGhost}
                  opacity={ghostOpacity}
                />
              </mesh>
              <mesh position={[0, 0, 0]}>
                <boxGeometry args={[0.44, 0.36, 0.14]} />
                <meshStandardMaterial
                  color={ghostTint ?? '#111827'}
                  roughness={0.55}
                  transparent={isGhost}
                  opacity={ghostOpacity}
                />
              </mesh>
              {active && !isGhost && (
                <mesh position={[0, 0.2, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                  <ringGeometry args={[0.12, 0.18, 18]} />
                  <meshBasicMaterial color="#22d3ee" />
                </mesh>
              )}
            </group>
          </group>
        );
      })()}

      {/* === 9. ACTIVE BUZZER === */}
      {component.type === 'buzzer' && (
        <group>
          <PinLead worldPos={pinWorldPositions.pos} height={0.2} color="#f87171" />
          <PinLead worldPos={pinWorldPositions.neg} height={0.2} color="#38bdf8" />
          <group position={[centerX, BOARD_Y + 0.36, centerZ]} rotation={[0, yaw, 0]}>
            <mesh castShadow>
              <cylinderGeometry args={[0.38, 0.38, 0.42, 28]} />
              <meshStandardMaterial
                color={ghostTint ?? '#0f172a'}
                roughness={0.45}
                metalness={0.25}
                transparent={isGhost}
                opacity={ghostOpacity}
              />
            </mesh>
            {/* Sound Aperture Hole */}
            <mesh position={[0, 0.215, 0]}>
              <cylinderGeometry args={[0.1, 0.1, 0.02, 20]} />
              <meshStandardMaterial color="#ca8a04" metalness={0.8} roughness={0.3} />
            </mesh>
            {/* Expanding Sound Wave Ring when Buzzing */}
            {simState?.isBuzzing && !isGhost && (
              <mesh ref={pulseRef} position={[0, 0.25, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[0.28, 0.34, 28]} />
                <meshBasicMaterial color="#38bdf8" transparent opacity={0.7} />
              </mesh>
            )}
          </group>
        </group>
      )}
    </group>
  );
}
