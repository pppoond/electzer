import type { ComponentCatalogItem, ComponentType, LedColor } from '../types/circuit';

export const COMPONENT_CATALOG: Record<ComponentType, ComponentCatalogItem> = {
  power_supply: {
    type: 'power_supply',
    nameTh: 'แหล่งจ่ายไฟ DC',
    nameEn: 'DC Power Supply',
    category: 'power',
    categoryTh: 'แหล่งจ่ายไฟ',
    shortDescTh: 'จ่ายแรงดันไฟฟ้ากระแสตรง (3V / 5V / 9V / 12V) ให้กับวงจร',
    tipTh: 'เสียบขา + (VCC) ลงรางไฟสีแดง และขา - (GND) ลงรางไฟสีฟ้าเพื่อจ่ายไฟทั้งบอร์ด',
    pins: [
      { name: 'vcc', labelTh: 'ขั้วบวก (+)', labelEn: 'VCC (+)', offset: [0, 0], polarity: 'positive' },
      { name: 'gnd', labelTh: 'ขั้วลบ (-)', labelEn: 'GND (-)', offset: [0, 1], polarity: 'negative' },
    ],
    defaultParams: { voltage: 5 },
    pcbFootprint: 'HDR-1x2-2.54MM',
    schematicSymbol: 'DC_SOURCE',
    refPrefix: 'V',
  },
  resistor: {
    type: 'resistor',
    nameTh: 'ตัวต้านทาน',
    nameEn: 'Resistor',
    category: 'passive',
    categoryTh: 'อุปกรณ์พื้นฐาน',
    shortDescTh: 'จำกัดปริมาณกระแสไฟฟ้าและแบ่งแรงดันในวงจรตามกฎของโอห์ม (V = I × R)',
    tipTh: 'ไม่มีขั้ว สามารถเสียบสลับด้านได้ แถบสี 4 แถบบอกค่าความต้านทานเป็นโอห์ม (Ω)',
    pins: [
      { name: 'p1', labelTh: 'ขา 1', labelEn: 'Pin 1', offset: [0, 0], polarity: 'neutral' },
      { name: 'p2', labelTh: 'ขา 2', labelEn: 'Pin 2', offset: [3, 0], polarity: 'neutral' },
    ],
    defaultParams: { resistance: 220 },
    pcbFootprint: 'AXIAL-0.4',
    schematicSymbol: 'RESISTOR',
    refPrefix: 'R',
  },
  led: {
    type: 'led',
    nameTh: 'ไดโอดเปล่งแสง',
    nameEn: 'LED',
    category: 'output',
    categoryTh: 'เอาต์พุต',
    shortDescTh: 'เปล่งแสงเมื่อมีกระแสไหลผ่านในทิศทางที่ถูกต้อง (Anode + ไป Cathode -)',
    tipTh: 'ต้องต่ออนุกรมกับตัวต้านทาน (เช่น 220Ω สำหรับไฟ 5V) เสมอ ไม่งั้นกระแสเกินจะทำให้ LED ขาด!',
    pins: [
      { name: 'anode', labelTh: 'ขาบวก Anode (+)', labelEn: 'Anode (+)', offset: [0, 0], polarity: 'positive' },
      { name: 'cathode', labelTh: 'ขาลบ Cathode (-)', labelEn: 'Cathode (-)', offset: [1, 0], polarity: 'negative' },
    ],
    defaultParams: { color: 'red' as LedColor },
    pcbFootprint: 'LED-5MM',
    schematicSymbol: 'LED',
    refPrefix: 'D',
  },
  button: {
    type: 'button',
    nameTh: 'ปุ่มกดชั่วคราว',
    nameEn: 'Push Button',
    category: 'control',
    categoryTh: 'สวิตช์และควบคุม',
    shortDescTh: 'สวิตช์แบบกดติด-ปล่อยดับ (คลิกที่ตัวปุ่ม 3D เพื่อกดสลับสถานะ)',
    tipTh: 'นิยมใช้ควบคุมการทำงานชั่วคราว หรือใช้ร่วมกับวงจร RC และไมโครคอนโทรลเลอร์',
    pins: [
      { name: 'p1', labelTh: 'ขา 1', labelEn: 'Pin 1', offset: [0, 0], polarity: 'neutral' },
      { name: 'p2', labelTh: 'ขา 2', labelEn: 'Pin 2', offset: [2, 0], polarity: 'neutral' },
    ],
    defaultParams: { pressed: false },
    pcbFootprint: 'SW-TACT-6MM',
    schematicSymbol: 'PUSH_BUTTON',
    refPrefix: 'SW',
  },
  switch: {
    type: 'switch',
    nameTh: 'สวิตช์เลื่อน',
    nameEn: 'Slide Switch',
    category: 'control',
    categoryTh: 'สวิตช์และควบคุม',
    shortDescTh: 'สวิตช์เปิด-ปิดค้างสถานะ (SPST) คลิกบนโมเดล 3D เพื่อสับสวิตช์',
    tipTh: 'ใช้ตัดต่อวงจรหลักเพื่อเปิด-ปิดแหล่งจ่ายไฟหรือโหลดได้อย่างสะดวก',
    pins: [
      { name: 'p1', labelTh: 'ขา 1', labelEn: 'Pin 1', offset: [0, 0], polarity: 'neutral' },
      { name: 'p2', labelTh: 'ขา 2', labelEn: 'Pin 2', offset: [2, 0], polarity: 'neutral' },
    ],
    defaultParams: { closed: true },
    pcbFootprint: 'SW-SLIDE-SPST',
    schematicSymbol: 'SWITCH',
    refPrefix: 'SW',
  },
  potentiometer: {
    type: 'potentiometer',
    nameTh: 'ตัวต้านทานปรับค่าได้',
    nameEn: 'Potentiometer',
    category: 'control',
    categoryTh: 'สวิตช์และควบคุม',
    shortDescTh: 'ปรับค่าความต้านทานหรือแบ่งแรงดันได้ต่อเนื่อง (0% – 100%) ผ่านขากลาง Wiper',
    tipTh: 'ต่อขาซ้ายเข้า VCC ขาขวาเข้า GND แล้วดึงแรงดันที่ปรับค่าได้จากขากลาง (Wiper)',
    pins: [
      { name: 'left', labelTh: 'ขาซ้าย (1)', labelEn: 'Terminal 1', offset: [0, 0], polarity: 'neutral' },
      { name: 'wiper', labelTh: 'ขากลาง (Wiper)', labelEn: 'Wiper (2)', offset: [1, 0], polarity: 'neutral' },
      { name: 'right', labelTh: 'ขาขวา (3)', labelEn: 'Terminal 3', offset: [2, 0], polarity: 'neutral' },
    ],
    defaultParams: { resistance: 1000, position: 0.5 },
    pcbFootprint: 'POT-TRIMPOT-3P',
    schematicSymbol: 'POTENTIOMETER',
    refPrefix: 'RV',
  },
  capacitor: {
    type: 'capacitor',
    nameTh: 'ตัวเก็บประจุ',
    nameEn: 'Capacitor',
    category: 'passive',
    categoryTh: 'อุปกรณ์พื้นฐาน',
    shortDescTh: 'สะสมและคายประจุไฟฟ้า ใช้กรองไฟให้เรียบหรือสร้างวงจรหน่วงเวลา (RC Timing)',
    tipTh: 'ตัวเก็บประจุแบบอิเล็กโทรไลต์มีขั้ว: แถบสีขาวคือขั้วลบ (-) ต้องต่อให้ถูกขั้ว',
    pins: [
      { name: 'pos', labelTh: 'ขาบวก (+)', labelEn: 'Positive (+)', offset: [0, 0], polarity: 'positive' },
      { name: 'neg', labelTh: 'ขาลบ (-)', labelEn: 'Negative (-)', offset: [1, 0], polarity: 'negative' },
    ],
    defaultParams: { capacitance: 470 }, // in microfarads (µF)
    pcbFootprint: 'CP-RADIAL-5MM',
    schematicSymbol: 'CAPACITOR',
    refPrefix: 'C',
  },
  npn_transistor: {
    type: 'npn_transistor',
    nameTh: 'ทรานซิสเตอร์ NPN',
    nameEn: 'NPN Transistor (2N2222)',
    category: 'semiconductor',
    categoryTh: 'สารกึ่งตัวนำ',
    shortDescTh: 'ใช้กระแสไฟฟ้าขนาดเล็กที่ขา Base (B) ควบคุมการไหลของกระแสขนาดใหญ่ระหว่าง C → E',
    tipTh: 'หันด้านเรียบเข้าหาตัว เรียงขาจากซ้ายไปขวา: E (Emitter) - B (Base) - C (Collector)',
    pins: [
      { name: 'emitter', labelTh: 'ขา E (Emitter)', labelEn: 'Emitter (E)', offset: [0, 0], polarity: 'negative' },
      { name: 'base', labelTh: 'ขา B (Base)', labelEn: 'Base (B)', offset: [1, 0], polarity: 'neutral' },
      { name: 'collector', labelTh: 'ขา C (Collector)', labelEn: 'Collector (C)', offset: [2, 0], polarity: 'positive' },
    ],
    defaultParams: { beta: 100 },
    pcbFootprint: 'TO-92-EBC',
    schematicSymbol: 'NPN_BJT',
    refPrefix: 'Q',
  },
  buzzer: {
    type: 'buzzer',
    nameTh: 'บัซเซอร์ส่งเสียง',
    nameEn: 'Active Buzzer',
    category: 'output',
    categoryTh: 'เอาต์พุต',
    shortDescTh: 'ส่งเสียงสัญญาณเตือนเมื่อได้รับแรงดันไฟฟ้ากระแสตรงตั้งแต่ 2.5V ขึ้นไป',
    tipTh: 'สังเกตเครื่องหมาย + ที่ขาบวก ต้องต่อให้ถูกขั้วจึงจะเกิดเสียง',
    pins: [
      { name: 'pos', labelTh: 'ขาบวก (+)', labelEn: 'Positive (+)', offset: [0, 0], polarity: 'positive' },
      { name: 'neg', labelTh: 'ขาลบ (-)', labelEn: 'Negative (-)', offset: [2, 0], polarity: 'negative' },
    ],
    defaultParams: { frequency: 2400 },
    pcbFootprint: 'BUZZER-12MM',
    schematicSymbol: 'BUZZER',
    refPrefix: 'BZ',
  },
};

export const COMPONENT_LIST = Object.values(COMPONENT_CATALOG);

export const LED_SPECS: Record<LedColor, { vf: number; hex: string; glowHex: string; labelTh: string }> = {
  red: { vf: 1.9, hex: '#ef4444', glowHex: '#ff2e2e', labelTh: 'แดง (Red • 1.9V)' },
  yellow: { vf: 2.0, hex: '#eab308', glowHex: '#ffd000', labelTh: 'เหลือง (Yellow • 2.0V)' },
  green: { vf: 2.2, hex: '#22c55e', glowHex: '#00ff66', labelTh: 'เขียว (Green • 2.2V)' },
  blue: { vf: 3.1, hex: '#3b82f6', glowHex: '#2596ff', labelTh: 'น้ำเงิน (Blue • 3.1V)' },
  white: { vf: 3.2, hex: '#f8fafc', glowHex: '#e0f2fe', labelTh: 'ขาว (White • 3.2V)' },
};

export interface ResistorColorInfo {
  digit: number;
  hex: string;
  nameTh: string;
  nameEn: string;
  multiplierLabel: string;
  multiplierValue: number;
}

export const RESISTOR_COLOR_TABLE: ResistorColorInfo[] = [
  { digit: 0, hex: '#111827', nameTh: 'ดำ', nameEn: 'Black', multiplierLabel: '×1', multiplierValue: 1 },
  { digit: 1, hex: '#7c2d12', nameTh: 'น้ำตาล', nameEn: 'Brown', multiplierLabel: '×10', multiplierValue: 10 },
  { digit: 2, hex: '#dc2626', nameTh: 'แดง', nameEn: 'Red', multiplierLabel: '×100', multiplierValue: 100 },
  { digit: 3, hex: '#f97316', nameTh: 'ส้ม', nameEn: 'Orange', multiplierLabel: '×1k', multiplierValue: 1_000 },
  { digit: 4, hex: '#eab308', nameTh: 'เหลือง', nameEn: 'Yellow', multiplierLabel: '×10k', multiplierValue: 10_000 },
  { digit: 5, hex: '#16a34a', nameTh: 'เขียว', nameEn: 'Green', multiplierLabel: '×100k', multiplierValue: 100_000 },
  { digit: 6, hex: '#2563eb', nameTh: 'น้ำเงิน', nameEn: 'Blue', multiplierLabel: '×1M', multiplierValue: 1_000_000 },
  { digit: 7, hex: '#9333ea', nameTh: 'ม่วง', nameEn: 'Violet', multiplierLabel: '×10M', multiplierValue: 10_000_000 },
  { digit: 8, hex: '#64748b', nameTh: 'เทา', nameEn: 'Grey', multiplierLabel: '×100M', multiplierValue: 100_000_000 },
  { digit: 9, hex: '#f8fafc', nameTh: 'ขาว', nameEn: 'White', multiplierLabel: '×1G', multiplierValue: 1_000_000_000 },
];

export interface ResistorBandDetail {
  bandNumber: 1 | 2 | 3 | 4;
  roleTh: string;
  roleEn: string;
  hex: string;
  colorNameTh: string;
  colorNameEn: string;
  valueLabel: string;
  digitIndex: number;
}

export function getResistorBandDetails(ohms: number): {
  bands: [ResistorBandDetail, ResistorBandDetail, ResistorBandDetail, ResistorBandDetail];
  formulaTh: string;
  d1: number;
  d2: number;
  mult: number;
} {
  const safeOhms = Math.max(10, Math.min(9_900_000, Math.round(ohms)));
  const str = String(safeOhms);
  const d1 = Math.max(1, Math.min(9, Number(str[0] ?? 1)));
  const d2 = Math.max(0, Math.min(9, Number(str[1] ?? 0)));
  const mult = Math.max(0, Math.min(6, str.length - 2));

  const c1 = RESISTOR_COLOR_TABLE[d1] ?? RESISTOR_COLOR_TABLE[1];
  const c2 = RESISTOR_COLOR_TABLE[d2] ?? RESISTOR_COLOR_TABLE[0];
  const c3 = RESISTOR_COLOR_TABLE[mult] ?? RESISTOR_COLOR_TABLE[0];

  const computedOhms = (d1 * 10 + d2) * c3.multiplierValue;

  return {
    d1,
    d2,
    mult,
    formulaTh: `${d1}${d2} ${c3.multiplierLabel} = ${formatResistance(computedOhms)} (±5%)`,
    bands: [
      {
        bandNumber: 1,
        roleTh: 'แถบ 1 • หลักที่ 1',
        roleEn: 'Digit 1',
        hex: c1.hex,
        colorNameTh: c1.nameTh,
        colorNameEn: c1.nameEn,
        valueLabel: String(d1),
        digitIndex: d1,
      },
      {
        bandNumber: 2,
        roleTh: 'แถบ 2 • หลักที่ 2',
        roleEn: 'Digit 2',
        hex: c2.hex,
        colorNameTh: c2.nameTh,
        colorNameEn: c2.nameEn,
        valueLabel: String(d2),
        digitIndex: d2,
      },
      {
        bandNumber: 3,
        roleTh: 'แถบ 3 • ตัวคูณ',
        roleEn: 'Multiplier',
        hex: c3.hex,
        colorNameTh: c3.nameTh,
        colorNameEn: c3.nameEn,
        valueLabel: c3.multiplierLabel,
        digitIndex: mult,
      },
      {
        bandNumber: 4,
        roleTh: 'แถบ 4 • ความคลาดเคลื่อน',
        roleEn: 'Tolerance',
        hex: '#d4af37',
        colorNameTh: 'ทอง',
        colorNameEn: 'Gold',
        valueLabel: '±5%',
        digitIndex: -1,
      },
    ],
  };
}

/**
 * Computes standard 4-band resistor color hex values (digit1, digit2, multiplier, tolerance=gold).
 */
export function getResistorColorBands(ohms: number): [string, string, string, string] {
  const { bands } = getResistorBandDetails(ohms);
  return [bands[0].hex, bands[1].hex, bands[2].hex, bands[3].hex];
}

export function formatResistance(ohms: number): string {
  if (ohms >= 1_000_000) return `${(ohms / 1_000_000).toFixed(ohms % 1_000_000 === 0 ? 0 : 1)}MΩ`;
  if (ohms >= 1_000) return `${(ohms / 1_000).toFixed(ohms % 1_000 === 0 ? 0 : 1)}kΩ`;
  return `${Math.round(ohms)}Ω`;
}

export function formatCurrent(amps: number): string {
  const abs = Math.abs(amps);
  if (abs < 1e-6) return '0.0 mA';
  if (abs < 1e-3) return `${(amps * 1_000_000).toFixed(1)} µA`;
  if (abs < 1) return `${(amps * 1_000).toFixed(1)} mA`;
  return `${amps.toFixed(2)} A`;
}

export function formatPower(watts: number): string {
  const abs = Math.abs(watts);
  if (abs < 1e-5) return '0.0 mW';
  if (abs < 1) return `${(watts * 1_000).toFixed(1)} mW`;
  return `${watts.toFixed(2)} W`;
}
