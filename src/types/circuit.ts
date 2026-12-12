export type ComponentType =
  | 'power_supply'
  | 'resistor'
  | 'led'
  | 'button'
  | 'switch'
  | 'potentiometer'
  | 'capacitor'
  | 'npn_transistor'
  | 'buzzer';

export type RotationDeg = 0 | 90 | 180 | 270;

export type LedColor = 'red' | 'green' | 'blue' | 'yellow' | 'white';

export type WireColor =
  | '#ef4444' // Red (VCC)
  | '#3b82f6' // Blue (GND/Signal)
  | '#22c55e' // Green
  | '#eab308' // Yellow
  | '#f97316' // Orange
  | '#a855f7' // Purple
  | '#e2e8f0'; // White

export interface PinDefinition {
  name: string;
  labelTh: string;
  labelEn: string;
  /** Offset in breadboard grid units relative to anchor hole (before rotation) */
  offset: [number, number];
  polarity?: 'positive' | 'negative' | 'neutral';
}

export interface ComponentCatalogItem {
  type: ComponentType;
  nameTh: string;
  nameEn: string;
  category: 'power' | 'passive' | 'output' | 'control' | 'semiconductor';
  categoryTh: string;
  shortDescTh: string;
  tipTh: string;
  pins: PinDefinition[];
  defaultParams: Record<string, number | string | boolean>;
  /** PCB-Ready metadata for Phase 2 bridge */
  pcbFootprint: string;
  schematicSymbol: string;
  refPrefix: string; // e.g., R, D, U, SW, C, V, RV, BZ
}

export interface PlacedComponent {
  id: string;
  type: ComponentType;
  /** Reference designator e.g. R1, D1, V1 */
  designator: string;
  /** Anchor breadboard hole ID e.g. "C10", "TP1" */
  anchorHole: string;
  rotation: RotationDeg;
  params: Record<string, number | string | boolean>;
}

export interface WireConnection {
  id: string;
  fromHole: string;
  toHole: string;
  color: string;
}

export interface CircuitDocument {
  id: string;
  name: string;
  description?: string;
  components: PlacedComponent[];
  wires: WireConnection[];
  updatedAt: string;
}

export interface NetPinRef {
  componentId: string;
  designator: string;
  pinName: string;
  holeId: string;
}

export interface ElectricalNet {
  id: string;
  name: string;
  holes: string[];
  pins: NetPinRef[];
}

export interface Netlist {
  nets: ElectricalNet[];
  holeToNet: Record<string, string>;
}

export interface SimWarning {
  id: string;
  severity: 'error' | 'warning' | 'info';
  componentId?: string;
  titleTh: string;
  messageTh: string;
}

export interface ComponentSimState {
  componentId: string;
  type: ComponentType;
  /** Voltage at each pin (Volts) */
  pinVoltages: Record<string, number>;
  /** Voltage drop across primary terminals (Volts) */
  voltageDrop: number;
  /** Primary branch current (Amps) */
  current: number;
  /** Power dissipated (Watts) */
  power: number;
  /** LED brightness 0..1 */
  brightness?: number;
  /** LED/Resistor burnout or overload */
  isBurnedOut?: boolean;
  /** LED/Buzzer connected in reverse polarity */
  isReverseBiased?: boolean;
  /** Buzzer active state */
  isBuzzing?: boolean;
  /** Capacitor stored voltage (Volts) */
  capacitorVoltage?: number;
  /** NPN transistor operating region */
  transistorMode?: 'cutoff' | 'active' | 'saturation';
}

export interface SimulationResult {
  netlist: Netlist;
  /** Voltage of each electrical net ID (Volts) */
  netVoltages: Record<string, number>;
  /** Voltage of each hole ID (Volts) */
  holeVoltages: Record<string, number>;
  /** Detailed state per placed component */
  componentStates: Record<string, ComponentSimState>;
  /** Current through each wire (Amps, positive = fromHole -> toHole) */
  wireCurrents: Record<string, number>;
  /** Diagnostic warnings in Thai + English terms */
  warnings: SimWarning[];
  isShortCircuit: boolean;
  hasPower: boolean;
}
