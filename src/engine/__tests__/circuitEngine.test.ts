import { describe, expect, it } from 'vitest';
import { LESSONS } from '../../curriculum/lessons';
import type { PlacedComponent, WireConnection } from '../../types/circuit';
import {
  buildNetlist,
  getConnectedHoles,
  holeToWorld,
  worldToNearestHole,
} from '../breadboard';
import { solveCircuit } from '../mnaSolver';

describe('Breadboard connectivity & coordinates', () => {
  it('connects A-E vertically per column and power rails horizontally', () => {
    expect(getConnectedHoles('C10')).toEqual(['A10', 'B10', 'C10', 'D10', 'E10']);
    expect(getConnectedHoles('H5')).toEqual(['F5', 'G5', 'H5', 'I5', 'J5']);
    expect(getConnectedHoles('TP1')).toHaveLength(30);
    expect(getConnectedHoles('TN15')).toContain('TN1');
  });

  it('round-trips holeToWorld -> worldToNearestHole accurately', () => {
    for (const h of ['TP1', 'TN30', 'A1', 'E15', 'F15', 'J30', 'BP12', 'BN24']) {
      const [x, , z] = holeToWorld(h);
      expect(worldToNearestHole(x, z)).toBe(h);
    }
  });
});

describe('MNA DC & Transient Circuit Solver', () => {
  it('computes Ohms Law accurately (5V / 1kOhm = 5mA)', () => {
    const comps: PlacedComponent[] = [
      { id: 'v1', type: 'power_supply', designator: 'V1', anchorHole: 'TP2', rotation: 0, params: { voltage: 5 } },
      { id: 'r1', type: 'resistor', designator: 'R1', anchorHole: 'C10', rotation: 0, params: { resistance: 1000 } },
    ];
    const wires: WireConnection[] = [
      { id: 'w1', fromHole: 'TP10', toHole: 'A10', color: '#ef4444' },
      { id: 'w2', fromHole: 'A13', toHole: 'TN13', color: '#3b82f6' },
    ];
    const { result } = solveCircuit(comps, wires);
    expect(result.isShortCircuit).toBe(false);
    expect(result.componentStates.r1.voltageDrop).toBeCloseTo(5, 2);
    expect(result.componentStates.r1.current).toBeCloseTo(0.005, 4);
  });

  it('computes series voltage divider midpoint (5V across 1k + 1k = 2.5V)', () => {
    const comps: PlacedComponent[] = [
      { id: 'v1', type: 'power_supply', designator: 'V1', anchorHole: 'TP2', rotation: 0, params: { voltage: 5 } },
      { id: 'r1', type: 'resistor', designator: 'R1', anchorHole: 'C5', rotation: 0, params: { resistance: 1000 } },
      { id: 'r2', type: 'resistor', designator: 'R2', anchorHole: 'D8', rotation: 0, params: { resistance: 1000 } },
    ];
    const wires: WireConnection[] = [
      { id: 'w1', fromHole: 'TP5', toHole: 'A5', color: '#ef4444' },
      { id: 'w2', fromHole: 'A11', toHole: 'TN11', color: '#3b82f6' },
    ];
    const { result } = solveCircuit(comps, wires);
    expect(result.holeVoltages.A8).toBeCloseTo(2.5, 2);
  });

  it('detects LED burnout without resistor and safe lighting with 220 Ohm resistor', () => {
    // Burnout case (no resistor)
    const burnComps: PlacedComponent[] = [
      { id: 'v1', type: 'power_supply', designator: 'V1', anchorHole: 'TP2', rotation: 0, params: { voltage: 5 } },
      { id: 'd1', type: 'led', designator: 'D1', anchorHole: 'C10', rotation: 0, params: { color: 'red' } },
    ];
    const burnWires: WireConnection[] = [
      { id: 'w1', fromHole: 'TP10', toHole: 'A10', color: '#ef4444' },
      { id: 'w2', fromHole: 'A11', toHole: 'TN11', color: '#3b82f6' },
    ];
    const burnSim = solveCircuit(burnComps, burnWires).result;
    expect(burnSim.componentStates.d1.isBurnedOut).toBe(true);

    // Safe case (with 220 Ohm resistor)
    const safeComps: PlacedComponent[] = [
      { id: 'v1', type: 'power_supply', designator: 'V1', anchorHole: 'TP2', rotation: 0, params: { voltage: 5 } },
      { id: 'r1', type: 'resistor', designator: 'R1', anchorHole: 'C10', rotation: 0, params: { resistance: 220 } },
      { id: 'd1', type: 'led', designator: 'D1', anchorHole: 'D13', rotation: 0, params: { color: 'red' } },
    ];
    const safeWires: WireConnection[] = [
      { id: 'w1', fromHole: 'TP10', toHole: 'A10', color: '#ef4444' },
      { id: 'w2', fromHole: 'A14', toHole: 'TN14', color: '#3b82f6' },
    ];
    const safeSim = solveCircuit(safeComps, safeWires).result;
    expect(safeSim.componentStates.d1.isBurnedOut).toBeFalsy();
    expect(safeSim.componentStates.d1.brightness).toBeGreaterThan(0.5);
    expect(safeSim.componentStates.d1.current).toBeGreaterThan(0.01);
    expect(safeSim.componentStates.d1.current).toBeLessThan(0.02);
  });

  it('charges a capacitor across multiple RC transient steps', () => {
    const comps: PlacedComponent[] = [
      { id: 'v1', type: 'power_supply', designator: 'V1', anchorHole: 'TP2', rotation: 0, params: { voltage: 5 } },
      { id: 'r1', type: 'resistor', designator: 'R1', anchorHole: 'C10', rotation: 0, params: { resistance: 1000 } },
      { id: 'c1', type: 'capacitor', designator: 'C1', anchorHole: 'D13', rotation: 0, params: { capacitance: 470 } },
    ];
    const wires: WireConnection[] = [
      { id: 'w1', fromHole: 'TP10', toHole: 'A10', color: '#ef4444' },
      { id: 'w2', fromHole: 'A14', toHole: 'TN14', color: '#3b82f6' },
    ];
    let mem = { capacitorVoltages: {} };
    let vCap = 0;
    for (let i = 0; i < 20; i++) {
      const step = solveCircuit(comps, wires, mem, 0.1);
      mem = step.nextMemory;
      vCap = step.result.componentStates.c1.capacitorVoltage ?? 0;
    }
    expect(vCap).toBeGreaterThan(4.0);
  });

  it('switches an NPN transistor from cutoff to saturation when base is driven', () => {
    const lesson7 = LESSONS.find((l) => l.id === 'lesson-7-transistor')!;
    // Initially switch is OFF & base disconnected -> cutoff
    const initial = solveCircuit(lesson7.starterComponents, lesson7.starterWires).result;
    expect(initial.componentStates.l7_q1.transistorMode).toBe('cutoff');

    // Connect base wire E14 -> F18 and close switch SW1
    const comps = lesson7.starterComponents.map((c) =>
      c.id === 'l7_sw1' ? { ...c, params: { closed: true } } : c
    );
    const wires: WireConnection[] = [
      ...lesson7.starterWires,
      { id: 'w_base', fromHole: 'E14', toHole: 'F18', color: '#22c55e' },
    ];
    const active = solveCircuit(comps, wires).result;
    expect(['saturation', 'active']).toContain(active.componentStates.l7_q1.transistorMode);
    expect(active.componentStates.l7_d1.brightness).toBeGreaterThan(0.3);
  });

  it('detects direct short circuits safely without NaN', () => {
    const comps: PlacedComponent[] = [
      { id: 'v1', type: 'power_supply', designator: 'V1', anchorHole: 'TP2', rotation: 0, params: { voltage: 5 } },
    ];
    const wires: WireConnection[] = [
      { id: 'w_short', fromHole: 'TP5', toHole: 'TN5', color: '#ef4444' },
    ];
    const { result } = solveCircuit(comps, wires);
    expect(result.isShortCircuit).toBe(true);
    expect(Number.isNaN(result.componentStates.v1.current)).toBe(false);
    expect(buildNetlist(comps, wires).nets.some((n) => n.name === 'SHORT_VCC_GND')).toBe(true);
  });

  it('assembles every lesson demoSteps cleanly without short circuits', () => {
    for (const lesson of LESSONS) {
      let comps: PlacedComponent[] = [];
      let wires: WireConnection[] = [];
      for (const step of lesson.demoSteps) {
        if (step.addComponent) comps = [...comps, structuredClone(step.addComponent)];
        if (step.addWire) wires = [...wires, structuredClone(step.addWire)];
        if (step.updateParam) {
          const { componentId, key, value } = step.updateParam;
          comps = comps.map((c) =>
            c.id === componentId ? { ...c, params: { ...c.params, [key]: value } } : c
          );
        }
      }
      // Step transient a few times for capacitor lessons
      let mem = { capacitorVoltages: {} };
      let res = solveCircuit(comps, wires, mem, 0.1);
      for (let i = 0; i < 12; i++) {
        res = solveCircuit(comps, wires, res.nextMemory, 0.1);
      }
      expect(res.result.isShortCircuit, `Short circuit in ${lesson.id}`).toBe(false);
      const passed = lesson.objectives.every((obj) =>
        obj.check(comps, wires, res.result, { openedSchematic: true })
      );
      expect(passed, `Demo for ${lesson.id} did not satisfy all lesson objectives`).toBe(true);
    }
  });
});
