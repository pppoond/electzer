import { COMPONENT_CATALOG } from '../catalog/components';
import type {
  ElectricalNet,
  Netlist,
  NetPinRef,
  PlacedComponent,
  RotationDeg,
  WireConnection,
} from '../types/circuit';

export const BOARD_COLS = 30;
export const HOLE_PITCH = 0.44; // 3D world units per 2.54mm pitch

export const ROW_KEYS = [
  'TP',
  'TN',
  'A',
  'B',
  'C',
  'D',
  'E',
  'F',
  'G',
  'H',
  'I',
  'J',
  'BP',
  'BN',
] as const;

export type RowKey = (typeof ROW_KEYS)[number];

/** Visual Z coordinate offsets for each row (in pitch units) to create realistic rail gaps & center ravine */
const ROW_VISUAL_Z: Record<RowKey, number> = {
  TP: -7.7,
  TN: -6.7,
  A: -5.1,
  B: -4.1,
  C: -3.1,
  D: -2.1,
  E: -1.1,
  F: 1.1,
  G: 2.1,
  H: 3.1,
  I: 4.1,
  J: 5.1,
  BP: 6.7,
  BN: 7.7,
};

export interface ParsedHole {
  id: string;
  row: RowKey;
  rowIndex: number; // 0..13
  col: number; // 1..30
  stripId: string; // Electrical internal strip identifier
}

const HOLE_MAP = new Map<string, ParsedHole>();
const ALL_HOLES_LIST: ParsedHole[] = [];
const STRIP_TO_HOLES = new Map<string, string[]>();

function computeStripId(row: RowKey, col: number): string {
  if (row === 'TP') return 'RAIL_TP';
  if (row === 'TN') return 'RAIL_TN';
  if (row === 'BP') return 'RAIL_BP';
  if (row === 'BN') return 'RAIL_BN';
  if (row === 'A' || row === 'B' || row === 'C' || row === 'D' || row === 'E') {
    return `TOP_C${col}`;
  }
  return `BOT_C${col}`;
}

// Initialize breadboard lookup tables once
ROW_KEYS.forEach((row, rowIndex) => {
  for (let col = 1; col <= BOARD_COLS; col++) {
    const id = `${row}${col}`;
    const stripId = computeStripId(row, col);
    const parsed: ParsedHole = { id, row, rowIndex, col, stripId };
    HOLE_MAP.set(id, parsed);
    ALL_HOLES_LIST.push(parsed);
    const list = STRIP_TO_HOLES.get(stripId) ?? [];
    list.push(id);
    STRIP_TO_HOLES.set(stripId, list);
  }
});

export function getAllHoles(): ParsedHole[] {
  return ALL_HOLES_LIST;
}

export function parseHole(holeId: string): ParsedHole | null {
  return HOLE_MAP.get(holeId) ?? null;
}

export function holeFromGrid(col: number, rowIndex: number): string | null {
  if (col < 1 || col > BOARD_COLS) return null;
  if (rowIndex < 0 || rowIndex >= ROW_KEYS.length) return null;
  return `${ROW_KEYS[rowIndex]}${col}`;
}

/** Returns all hole IDs internally connected by the breadboard's metal clip */
export function getConnectedHoles(holeId: string): string[] {
  const parsed = HOLE_MAP.get(holeId);
  if (!parsed) return [];
  return STRIP_TO_HOLES.get(parsed.stripId) ?? [];
}

/** Converts a hole ID to 3D world coordinates [x, y, z] on top surface of the breadboard */
export function holeToWorld(holeId: string, y = 0.22): [number, number, number] {
  const parsed = HOLE_MAP.get(holeId);
  if (!parsed) return [0, y, 0];
  const x = (parsed.col - (BOARD_COLS + 1) / 2) * HOLE_PITCH;
  const z = ROW_VISUAL_Z[parsed.row] * HOLE_PITCH;
  return [x, y, z];
}

/** Finds the nearest breadboard hole to a 3D world (x, z) position */
export function worldToNearestHole(x: number, z: number, maxDistance = 0.42): string | null {
  const approxCol = Math.round(x / HOLE_PITCH + (BOARD_COLS + 1) / 2);
  if (approxCol < 1 || approxCol > BOARD_COLS) return null;

  let bestHole: string | null = null;
  let bestDistSq = maxDistance * maxDistance;

  for (const row of ROW_KEYS) {
    const hz = ROW_VISUAL_Z[row] * HOLE_PITCH;
    const hx = (approxCol - (BOARD_COLS + 1) / 2) * HOLE_PITCH;
    const dx = x - hx;
    const dz = z - hz;
    const dSq = dx * dx + dz * dz;
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      bestHole = `${row}${approxCol}`;
    }
  }
  return bestHole;
}

/** Rotates a 2D pin offset (dCol, dRow) clockwise in 90-degree increments */
export function rotateOffset(offset: [number, number], rotation: RotationDeg): [number, number] {
  const [dc, dr] = offset;
  switch (rotation) {
    case 0:
      return [dc, dr];
    case 90:
      return [-dr, dc];
    case 180:
      return [-dc, -dr];
    case 270:
      return [dr, -dc];
  }
}

/** Computes the breadboard hole IDs for every pin of a component, or null if out of bounds */
export function resolveComponentPinHoles(
  type: PlacedComponent['type'],
  anchorHole: string,
  rotation: RotationDeg
): Record<string, string> | null {
  const anchor = parseHole(anchorHole);
  if (!anchor) return null;
  const spec = COMPONENT_CATALOG[type];
  const result: Record<string, string> = {};
  for (const pin of spec.pins) {
    const [dc, dr] = rotateOffset(pin.offset, rotation);
    const targetHole = holeFromGrid(anchor.col + dc, anchor.rowIndex + dr);
    if (!targetHole) return null;
    result[pin.name] = targetHole;
  }
  return result;
}

/** Builds the electrical Netlist using Union-Find across internal breadboard strips + jumper wires */
export function buildNetlist(components: PlacedComponent[], wires: WireConnection[]): Netlist {
  const parent = new Map<string, string>();

  const find = (x: string): string => {
    let curr = x;
    while (parent.has(curr) && parent.get(curr) !== curr) {
      curr = parent.get(curr)!;
    }
    // Path compression
    let node = x;
    while (parent.has(node) && parent.get(node) !== curr) {
      const next = parent.get(node)!;
      parent.set(node, curr);
      node = next;
    }
    return curr;
  };

  const union = (a: string, b: string) => {
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) {
      parent.set(ra, rb);
    }
  };

  const ensureNode = (stripId: string) => {
    if (!parent.has(stripId)) {
      parent.set(stripId, stripId);
    }
  };

  // Collect all active strips from components and wires
  const pinRefsByStrip = new Map<string, NetPinRef[]>();
  const activeStrips = new Set<string>();

  for (const comp of components) {
    const pinHoles = resolveComponentPinHoles(comp.type, comp.anchorHole, comp.rotation);
    if (!pinHoles) continue;
    for (const [pinName, holeId] of Object.entries(pinHoles)) {
      const parsed = parseHole(holeId);
      if (!parsed) continue;
      ensureNode(parsed.stripId);
      activeStrips.add(parsed.stripId);
      const refs = pinRefsByStrip.get(parsed.stripId) ?? [];
      refs.push({
        componentId: comp.id,
        designator: comp.designator,
        pinName,
        holeId,
      });
      pinRefsByStrip.set(parsed.stripId, refs);
    }
  }

  for (const wire of wires) {
    const from = parseHole(wire.fromHole);
    const to = parseHole(wire.toHole);
    if (!from || !to) continue;
    ensureNode(from.stripId);
    ensureNode(to.stripId);
    activeStrips.add(from.stripId);
    activeStrips.add(to.stripId);
    union(from.stripId, to.stripId);
  }

  // Group strips by root
  const groups = new Map<string, string[]>();
  for (const stripId of activeStrips) {
    const root = find(stripId);
    const list = groups.get(root) ?? [];
    list.push(stripId);
    groups.set(root, list);
  }

  const nets: ElectricalNet[] = [];
  const holeToNet: Record<string, string> = {};
  let netCounter = 1;

  for (const [, stripIds] of groups) {
    const pins: NetPinRef[] = [];
    const holes: string[] = [];

    for (const sId of stripIds) {
      const stripPins = pinRefsByStrip.get(sId);
      if (stripPins) pins.push(...stripPins);
      const stripHoles = STRIP_TO_HOLES.get(sId);
      if (stripHoles) holes.push(...stripHoles);
    }

    // Determine semantic PCB net name (GND / VCC / NET_n)
    let name = `NET_${netCounter}`;
    const hasGnd = pins.some((p) => {
      const comp = components.find((c) => c.id === p.componentId);
      return comp?.type === 'power_supply' && p.pinName === 'gnd';
    });
    const hasVcc = pins.some((p) => {
      const comp = components.find((c) => c.id === p.componentId);
      return comp?.type === 'power_supply' && p.pinName === 'vcc';
    });

    if (hasGnd && !hasVcc) name = 'GND';
    else if (hasVcc && !hasGnd) name = 'VCC';
    else if (hasVcc && hasGnd) name = 'SHORT_VCC_GND';
    else netCounter++;

    const netId = `net_${nets.length + 1}`;
    nets.push({ id: netId, name, holes, pins });
    for (const h of holes) {
      holeToNet[h] = netId;
    }
  }

  return { nets, holeToNet };
}
