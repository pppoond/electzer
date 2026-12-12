import { LED_SPECS } from '../catalog/components';
import type {
  ComponentSimState,
  LedColor,
  PlacedComponent,
  SimulationResult,
  SimWarning,
  WireConnection,
} from '../types/circuit';
import { buildNetlist, parseHole, resolveComponentPinHoles } from './breadboard';

export interface TransientMemory {
  /** Capacitor stored voltage from previous timestep: componentId -> Volts */
  capacitorVoltages: Record<string, number>;
}

/**
 * Gaussian elimination with partial pivoting for linear system A * x = b.
 * Returns solution vector x, or null if singular.
 */
function solveLinearSystem(A: number[][], b: number[]): number[] | null {
  const n = b.length;
  if (n === 0) return [];
  const M = A.map((row, i) => [...row, b[i]]);

  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    let maxVal = Math.abs(M[col][col]);
    for (let r = col + 1; r < n; r++) {
      const v = Math.abs(M[r][col]);
      if (v > maxVal) {
        maxVal = v;
        pivotRow = r;
      }
    }
    if (maxVal < 1e-13) {
      return null;
    }
    if (pivotRow !== col) {
      const tmp = M[col];
      M[col] = M[pivotRow];
      M[pivotRow] = tmp;
    }

    const pivot = M[col][col];
    for (let j = col; j <= n; j++) {
      M[col][j] /= pivot;
    }
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const factor = M[r][col];
      if (Math.abs(factor) < 1e-15) continue;
      for (let j = col; j <= n; j++) {
        M[r][j] -= factor * M[col][j];
      }
    }
  }

  return M.map((row) => row[n]);
}

const G_MIN = 1e-9; // Minimum conductance to ground to prevent floating node singularity
const R_SOURCE_INTERNAL = 0.1; // Ohms — prevents singular short circuit and lets us detect shorts cleanly
const R_OPEN = 1e8;
const R_CLOSED = 0.05;
const LED_BURNOUT_CURRENT = 0.035; // 35mA
const LED_OPTIMAL_CURRENT = 0.018; // 18mA
const LED_ON_RESISTANCE = 15; // Dynamic series resistance of conducting LED

/**
 * Real-time Modified Nodal Analysis (MNA) DC + Transient Circuit Solver.
 */
export function solveCircuit(
  components: PlacedComponent[],
  wires: WireConnection[],
  memory: TransientMemory = { capacitorVoltages: {} },
  dtSeconds = 0.05
): { result: SimulationResult; nextMemory: TransientMemory } {
  const netlist = buildNetlist(components, wires);
  const warnings: SimWarning[] = [];

  // Map netId -> index (0..N-1)
  const netIds = netlist.nets.map((n) => n.id);
  const netIndex = new Map<string, number>();
  netIds.forEach((id, i) => netIndex.set(id, i));

  // Find ground reference net (GND pin of first power supply)
  const powerSupplies = components.filter((c) => c.type === 'power_supply');
  const hasPower = powerSupplies.length > 0;

  let groundNetIdx = -1;
  if (hasPower) {
    const firstSupply = powerSupplies[0];
    const pins = resolveComponentPinHoles(firstSupply.type, firstSupply.anchorHole, firstSupply.rotation);
    if (pins) {
      const gndNetId = netlist.holeToNet[pins.gnd];
      if (gndNetId && netIndex.has(gndNetId)) {
        groundNetIdx = netIndex.get(gndNetId)!;
      }
    }
  }

  const N = netIds.length;
  const resolvedPins = new Map<string, Record<string, string>>();
  for (const c of components) {
    const p = resolveComponentPinHoles(c.type, c.anchorHole, c.rotation);
    if (p) resolvedPins.set(c.id, p);
  }

  // Helper to get net index for a component pin
  const getPinNetIdx = (compId: string, pinName: string): number => {
    const pins = resolvedPins.get(compId);
    if (!pins) return -1;
    const hole = pins[pinName];
    if (!hole) return -1;
    const nid = netlist.holeToNet[hole];
    if (!nid) return -1;
    return netIndex.get(nid) ?? -1;
  };

  // Iterative non-linear solver states (for LEDs & NPN transistors)
  const ledConducting = new Map<string, boolean>();
  const bjtMode = new Map<string, 'cutoff' | 'active' | 'saturation'>();
  const bjtIb = new Map<string, number>();

  for (const c of components) {
    if (c.type === 'led') ledConducting.set(c.id, true);
    if (c.type === 'npn_transistor') {
      bjtMode.set(c.id, 'cutoff');
      bjtIb.set(c.id, 0);
    }
  }

  let voltages = new Array<number>(N).fill(0);

  if (N > 0 && groundNetIdx >= 0) {
    const MAX_ITERS = 14;

    for (let iter = 0; iter < MAX_ITERS; iter++) {
      // Build conductance matrix G (N x N) and current vector I (N)
      const G: number[][] = Array.from({ length: N }, () => new Array<number>(N).fill(0));
      const I: number[] = new Array<number>(N).fill(0);

      // Tiny leakage to ground on every node to avoid floating islands
      for (let i = 0; i < N; i++) {
        G[i][i] += G_MIN;
      }

      const stampConductance = (a: number, b: number, g: number) => {
        if (a < 0 || b < 0 || a === b) return;
        G[a][a] += g;
        G[b][b] += g;
        G[a][b] -= g;
        G[b][a] -= g;
      };

      const stampCurrentSource = (fromNode: number, toNode: number, amps: number) => {
        if (fromNode < 0 || toNode < 0 || fromNode === toNode) return;
        I[fromNode] -= amps;
        I[toNode] += amps;
      };

      // Stamp Voltage Source with small series resistance (Norton equivalent: G = 1/Rs, I = V/Rs)
      const stampVoltageWithRs = (posNode: number, negNode: number, v: number, rs: number) => {
        if (posNode < 0 || negNode < 0 || posNode === negNode) return;
        const g = 1 / rs;
        stampConductance(posNode, negNode, g);
        stampCurrentSource(negNode, posNode, v * g);
      };

      for (const comp of components) {
        switch (comp.type) {
          case 'power_supply': {
            const vcc = getPinNetIdx(comp.id, 'vcc');
            const gnd = getPinNetIdx(comp.id, 'gnd');
            const v = Number(comp.params.voltage ?? 5);
            stampVoltageWithRs(vcc, gnd, v, R_SOURCE_INTERNAL);
            break;
          }
          case 'resistor': {
            const p1 = getPinNetIdx(comp.id, 'p1');
            const p2 = getPinNetIdx(comp.id, 'p2');
            const r = Math.max(1, Number(comp.params.resistance ?? 220));
            stampConductance(p1, p2, 1 / r);
            break;
          }
          case 'button': {
            const p1 = getPinNetIdx(comp.id, 'p1');
            const p2 = getPinNetIdx(comp.id, 'p2');
            const pressed = Boolean(comp.params.pressed);
            stampConductance(p1, p2, 1 / (pressed ? R_CLOSED : R_OPEN));
            break;
          }
          case 'switch': {
            const p1 = getPinNetIdx(comp.id, 'p1');
            const p2 = getPinNetIdx(comp.id, 'p2');
            const closed = Boolean(comp.params.closed);
            stampConductance(p1, p2, 1 / (closed ? R_CLOSED : R_OPEN));
            break;
          }
          case 'potentiometer': {
            const left = getPinNetIdx(comp.id, 'left');
            const wiper = getPinNetIdx(comp.id, 'wiper');
            const right = getPinNetIdx(comp.id, 'right');
            const totalR = Math.max(10, Number(comp.params.resistance ?? 1000));
            const pos = Math.max(0.01, Math.min(0.99, Number(comp.params.position ?? 0.5)));
            const r1 = totalR * pos;
            const r2 = totalR * (1 - pos);
            stampConductance(left, wiper, 1 / r1);
            stampConductance(wiper, right, 1 / r2);
            break;
          }
          case 'led': {
            const anode = getPinNetIdx(comp.id, 'anode');
            const cathode = getPinNetIdx(comp.id, 'cathode');
            const color = (comp.params.color as LedColor) ?? 'red';
            const vf = LED_SPECS[color]?.vf ?? 2.0;
            if (ledConducting.get(comp.id)) {
              stampVoltageWithRs(anode, cathode, vf, LED_ON_RESISTANCE);
            } else {
              stampConductance(anode, cathode, 1 / R_OPEN);
            }
            break;
          }
          case 'capacitor': {
            const pos = getPinNetIdx(comp.id, 'pos');
            const neg = getPinNetIdx(comp.id, 'neg');
            const cMicroF = Math.max(1, Number(comp.params.capacitance ?? 470));
            const C = cMicroF * 1e-6;
            const vPrev = memory.capacitorVoltages[comp.id] ?? 0;
            // Backward Euler companion model: Req = dt / C, Veq = vPrev
            const rEq = Math.max(1, dtSeconds / C);
            stampVoltageWithRs(pos, neg, vPrev, rEq);
            break;
          }
          case 'npn_transistor': {
            const e = getPinNetIdx(comp.id, 'emitter');
            const b = getPinNetIdx(comp.id, 'base');
            const c = getPinNetIdx(comp.id, 'collector');
            const beta = Number(comp.params.beta ?? 100);
            const mode = bjtMode.get(comp.id) ?? 'cutoff';

            if (mode === 'cutoff') {
              stampConductance(b, e, 1 / R_OPEN);
              stampConductance(c, e, 1 / R_OPEN);
            } else if (mode === 'saturation') {
              // Base-Emitter diode conducting (~0.7V), Collector-Emitter saturated (~0.2V)
              stampVoltageWithRs(b, e, 0.7, 25);
              stampVoltageWithRs(c, e, 0.2, 5);
            } else {
              // Active region: Vbe ~ 0.7V, Ic = beta * Ib
              stampVoltageWithRs(b, e, 0.7, 25);
              const ib = Math.max(0, bjtIb.get(comp.id) ?? 0);
              const ic = beta * ib;
              stampCurrentSource(c, e, ic);
              stampConductance(c, e, 1 / 50000); // Early effect output conductance
            }
            break;
          }
          case 'buzzer': {
            const pos = getPinNetIdx(comp.id, 'pos');
            const neg = getPinNetIdx(comp.id, 'neg');
            // Active piezo buzzer ~250 Ohm load
            stampConductance(pos, neg, 1 / 250);
            break;
          }
        }
      }

      // Enforce ground node voltage = 0
      for (let j = 0; j < N; j++) {
        G[groundNetIdx][j] = 0;
      }
      G[groundNetIdx][groundNetIdx] = 1;
      I[groundNetIdx] = 0;

      const sol = solveLinearSystem(G, I);
      if (!sol) break;
      voltages = sol;

      // Update non-linear device states and check convergence
      let changed = false;

      for (const comp of components) {
        if (comp.type === 'led') {
          const a = getPinNetIdx(comp.id, 'anode');
          const k = getPinNetIdx(comp.id, 'cathode');
          if (a < 0 || k < 0) continue;
          const vd = voltages[a] - voltages[k];
          const color = (comp.params.color as LedColor) ?? 'red';
          const vf = LED_SPECS[color]?.vf ?? 2.0;
          const wasOn = ledConducting.get(comp.id) ?? false;
          const shouldBeOn = vd > vf - 0.02;
          if (wasOn !== shouldBeOn) {
            ledConducting.set(comp.id, shouldBeOn);
            changed = true;
          }
        } else if (comp.type === 'npn_transistor') {
          const e = getPinNetIdx(comp.id, 'emitter');
          const b = getPinNetIdx(comp.id, 'base');
          const c = getPinNetIdx(comp.id, 'collector');
          if (e < 0 || b < 0 || c < 0) continue;
          const vbe = voltages[b] - voltages[e];
          const vce = voltages[c] - voltages[e];
          const prevMode = bjtMode.get(comp.id) ?? 'cutoff';

          let nextMode: 'cutoff' | 'active' | 'saturation' = 'cutoff';
          if (vbe < 0.62) {
            nextMode = 'cutoff';
            bjtIb.set(comp.id, 0);
          } else {
            const ib = Math.max(0, (vbe - 0.7) / 25);
            bjtIb.set(comp.id, ib);
            if (vce <= 0.35) {
              nextMode = 'saturation';
            } else {
              nextMode = 'active';
            }
          }
          if (nextMode !== prevMode) {
            bjtMode.set(comp.id, nextMode);
            changed = true;
          }
        }
      }

      if (!changed) break;
    }
  }

  // Build net & hole voltage maps
  const netVoltages: Record<string, number> = {};
  netIds.forEach((id, idx) => {
    const v = voltages[idx] ?? 0;
    netVoltages[id] = Math.abs(v) < 1e-6 ? 0 : v;
  });

  const holeVoltages: Record<string, number> = {};
  for (const [holeId, netId] of Object.entries(netlist.holeToNet)) {
    holeVoltages[holeId] = netVoltages[netId] ?? 0;
  }

  // Compute component electrical states & diagnostics
  const componentStates: Record<string, ComponentSimState> = {};
  const nextCapVoltages: Record<string, number> = {};
  let isShortCircuit = false;

  for (const comp of components) {
    const pins = resolvedPins.get(comp.id);
    const pinVoltages: Record<string, number> = {};
    if (pins) {
      for (const [pName, hId] of Object.entries(pins)) {
        pinVoltages[pName] = holeVoltages[hId] ?? 0;
      }
    }

    let voltageDrop = 0;
    let current = 0;
    let power = 0;
    const state: ComponentSimState = {
      componentId: comp.id,
      type: comp.type,
      pinVoltages,
      voltageDrop: 0,
      current: 0,
      power: 0,
    };

    switch (comp.type) {
      case 'power_supply': {
        const vTarget = Number(comp.params.voltage ?? 5);
        const vActual = (pinVoltages.vcc ?? 0) - (pinVoltages.gnd ?? 0);
        const vccIdx = getPinNetIdx(comp.id, 'vcc');
        const gndIdx = getPinNetIdx(comp.id, 'gnd');
        if (vccIdx >= 0 && vccIdx === gndIdx) {
          isShortCircuit = true;
          current = vTarget / R_SOURCE_INTERNAL;
        } else {
          current = Math.max(0, (vTarget - vActual) / R_SOURCE_INTERNAL);
          if (current > 2.0) {
            isShortCircuit = true;
          }
        }
        voltageDrop = vActual;
        power = Math.abs(vActual * current);
        if (isShortCircuit) {
          warnings.push({
            id: `short_${comp.id}`,
            severity: 'error',
            componentId: comp.id,
            titleTh: '⚡ ตรวจพบไฟฟ้าลัดวงจร (Short Circuit)!',
            messageTh: `ขั้วบวก (+) และขั้วลบ (-) ของ ${comp.designator} เชื่อมถึงกันโดยตรงโดยไม่มีโหลดจำกัดกระแส`,
          });
        }
        break;
      }
      case 'resistor': {
        const r = Math.max(1, Number(comp.params.resistance ?? 220));
        voltageDrop = (pinVoltages.p1 ?? 0) - (pinVoltages.p2 ?? 0);
        current = voltageDrop / r;
        power = Math.abs(voltageDrop * current);
        if (power > 0.25) {
          state.isBurnedOut = true;
          warnings.push({
            id: `res_overheat_${comp.id}`,
            severity: 'warning',
            componentId: comp.id,
            titleTh: `🔥 ตัวต้านทาน ${comp.designator} ร้อนเกินพิกัด (> 0.25W)`,
            messageTh: `กำลังไฟฟ้าอยู่ที่ ${(power * 1000).toFixed(0)} mW ควรเพิ่มค่าความต้านทาน (Ω) ให้สูงขึ้น`,
          });
        }
        break;
      }
      case 'led': {
        const color = (comp.params.color as LedColor) ?? 'red';
        const vf = LED_SPECS[color]?.vf ?? 2.0;
        voltageDrop = (pinVoltages.anode ?? 0) - (pinVoltages.cathode ?? 0);
        const isOn = ledConducting.get(comp.id) && voltageDrop > vf - 0.02;
        if (isOn) {
          current = Math.max(0, (voltageDrop - vf) / LED_ON_RESISTANCE);
        } else {
          current = 0;
        }
        power = Math.abs(voltageDrop * current);

        if (voltageDrop < -0.5) {
          state.isReverseBiased = true;
          warnings.push({
            id: `led_rev_${comp.id}`,
            severity: 'info',
            componentId: comp.id,
            titleTh: `🔄 ${comp.designator} ต่อกลับขั้ว (Reverse Polarity)`,
            messageTh: `ขาบวก Anode (+) มีแรงดันต่ำกว่าขาลบ Cathode (-) ลองหมุน LED (กด R) หรือสลับสายไฟ`,
          });
        }

        if (current > LED_BURNOUT_CURRENT) {
          state.isBurnedOut = true;
          state.brightness = 0;
          warnings.push({
            id: `led_burn_${comp.id}`,
            severity: 'error',
            componentId: comp.id,
            titleTh: `💥 ${comp.designator} ขาด! กระแสเกิน ${(current * 1000).toFixed(1)} mA`,
            messageTh: `LED รับกระแสได้สูงสุด ~30 mA กรุณาต่อตัวต้านทานจำกัดกระแส (เช่น 220Ω–330Ω) อนุกรมกับ LED`,
          });
        } else {
          state.brightness = Math.min(1, current / LED_OPTIMAL_CURRENT);
        }
        break;
      }
      case 'button': {
        const pressed = Boolean(comp.params.pressed);
        voltageDrop = (pinVoltages.p1 ?? 0) - (pinVoltages.p2 ?? 0);
        current = voltageDrop / (pressed ? R_CLOSED : R_OPEN);
        power = Math.abs(voltageDrop * current);
        break;
      }
      case 'switch': {
        const closed = Boolean(comp.params.closed);
        voltageDrop = (pinVoltages.p1 ?? 0) - (pinVoltages.p2 ?? 0);
        current = voltageDrop / (closed ? R_CLOSED : R_OPEN);
        power = Math.abs(voltageDrop * current);
        break;
      }
      case 'potentiometer': {
        const totalR = Math.max(10, Number(comp.params.resistance ?? 1000));
        const pos = Math.max(0.01, Math.min(0.99, Number(comp.params.position ?? 0.5)));
        const r1 = totalR * pos;
        voltageDrop = (pinVoltages.left ?? 0) - (pinVoltages.wiper ?? 0);
        current = voltageDrop / r1;
        power = Math.abs(voltageDrop * current);
        break;
      }
      case 'capacitor': {
        const cMicroF = Math.max(1, Number(comp.params.capacitance ?? 470));
        const C = cMicroF * 1e-6;
        const vNow = (pinVoltages.pos ?? 0) - (pinVoltages.neg ?? 0);
        const vPrev = memory.capacitorVoltages[comp.id] ?? 0;
        const rEq = Math.max(1, dtSeconds / C);
        voltageDrop = vNow;
        current = (vNow - vPrev) / rEq;
        power = Math.abs(vNow * current);
        state.capacitorVoltage = vNow;
        nextCapVoltages[comp.id] = vNow;
        break;
      }
      case 'npn_transistor': {
        const vbe = (pinVoltages.base ?? 0) - (pinVoltages.emitter ?? 0);
        const vce = (pinVoltages.collector ?? 0) - (pinVoltages.emitter ?? 0);
        const mode = bjtMode.get(comp.id) ?? 'cutoff';
        state.transistorMode = mode;
        voltageDrop = vce;
        if (mode === 'saturation') {
          current = Math.max(0, (vce - 0.2) / 5);
        } else if (mode === 'active') {
          const beta = Number(comp.params.beta ?? 100);
          current = beta * Math.max(0, (vbe - 0.7) / 25);
        } else {
          current = 0;
        }
        power = Math.abs(vce * current);
        break;
      }
      case 'buzzer': {
        voltageDrop = (pinVoltages.pos ?? 0) - (pinVoltages.neg ?? 0);
        current = voltageDrop / 250;
        power = Math.abs(voltageDrop * current);
        state.isBuzzing = voltageDrop >= 2.5;
        if (voltageDrop < -1.0) {
          state.isReverseBiased = true;
          warnings.push({
            id: `bz_rev_${comp.id}`,
            severity: 'info',
            componentId: comp.id,
            titleTh: `🔄 บัซเซอร์ ${comp.designator} ต่อกลับขั้ว`,
            messageTh: `กรุณาต่อขา + ของบัซเซอร์เข้ากับไฟบวกเพื่อให้เกิดเสียง`,
          });
        }
        break;
      }
    }

    state.voltageDrop = voltageDrop;
    state.current = current;
    state.power = power;
    componentStates[comp.id] = state;
  }

  // Estimate wire currents for animated 3D current flow visualization:
  // If a wire belongs to a net carrying active component current, propagate direction from higher-potential or source side.
  const wireCurrents: Record<string, number> = {};
  const netMaxCurrent = new Map<string, number>();

  for (const comp of components) {
    const st = componentStates[comp.id];
    const pins = resolvedPins.get(comp.id);
    if (!st || !pins) continue;
    const mag = Math.abs(st.current);
    if (mag < 1e-5) continue;
    for (const hId of Object.values(pins)) {
      const nid = netlist.holeToNet[hId];
      if (!nid) continue;
      netMaxCurrent.set(nid, Math.max(netMaxCurrent.get(nid) ?? 0, mag));
    }
  }

  for (const wire of wires) {
    const nid = netlist.holeToNet[wire.fromHole];
    const netI = nid ? netMaxCurrent.get(nid) ?? 0 : 0;
    if (netI > 1e-5 && hasPower) {
      // Determine visual flow sign based on rail/strip role
      const fromP = parseHole(wire.fromHole);
      const toP = parseHole(wire.toHole);
      let sign = 1;
      if (toP && (toP.row === 'TP' || toP.row === 'BP')) sign = -1;
      if (fromP && (fromP.row === 'TN' || fromP.row === 'BN')) sign = -1;
      wireCurrents[wire.id] = netI * sign;
    } else {
      wireCurrents[wire.id] = 0;
    }
  }

  return {
    result: {
      netlist,
      netVoltages,
      holeVoltages,
      componentStates,
      wireCurrents,
      warnings,
      isShortCircuit,
      hasPower,
    },
    nextMemory: {
      capacitorVoltages: nextCapVoltages,
    },
  };
}
