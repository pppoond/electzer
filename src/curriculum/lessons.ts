import type { PlacedComponent, SimulationResult, WireConnection } from '../types/circuit';

export interface LessonObjective {
  id: string;
  textTh: string;
  check: (
    components: PlacedComponent[],
    wires: WireConnection[],
    sim: SimulationResult,
    uiFlags: { openedSchematic: boolean }
  ) => boolean;
}

export interface LessonDefinition {
  id: string;
  number: number;
  titleTh: string;
  titleEn: string;
  difficulty: 'เริ่มต้น (Beginner)' | 'ปานกลาง (Intermediate)' | 'พร้อมต่อยอด PCB (Advanced)';
  summaryTh: string;
  theoryPointsTh: string[];
  hintTh: string;
  starterComponents: PlacedComponent[];
  starterWires: WireConnection[];
  objectives: LessonObjective[];
}

export const LESSONS: LessonDefinition[] = [
  {
    id: 'lesson-1-breadboard',
    number: 1,
    titleTh: 'รู้จักไฟฟ้าและโฟโต้บอร์ด',
    titleEn: 'Electricity & Breadboard Basics',
    difficulty: 'เริ่มต้น (Beginner)',
    summaryTh:
      'เรียนรู้โครงสร้างรูเชื่อมต่อภายในของโฟโต้บอร์ด (Breadboard) และต่อสายไฟให้ครบวงจรปิด (Closed Circuit) เพื่อให้ไฟ LED ติดสว่าง',
    theoryPointsTh: [
      'รางไฟด้านบน (+ สีแดง / - สีฟ้า) เชื่อมต่อถึงกันในแนวนอนตลอดทั้งแถว ใช้กระจายไฟเลี้ยง',
      'ช่องเสียบตรงกลาง (แถว A–E และ F–J) เชื่อมต่อถึงกันในแนวตั้งทีละคอลัมน์ (ลองเอาเมาส์ชี้รูเพื่อดูแถบโลหะด้านใน!)',
      'กระแสไฟฟ้าจะไหลได้ก็ต่อเมื่อมีเส้นทางครบวงจรจากขั้วบวก (+) ผ่านอุปกรณ์กลับไปยังขั้วลบ (-) GND',
    ],
    hintTh:
      'กดปุ่ม W (หรือเลือกเครื่องมือลากสายไฟ) แล้วคลิกรู A14 (แถวเดียวกับขาขวาของ LED D1) ลากไปเชื่อมกับรู TN14 บนรางไฟลบสีฟ้า',
    starterComponents: [
      { id: 'l1_v1', type: 'power_supply', designator: 'V1', anchorHole: 'TP2', rotation: 0, params: { voltage: 5 } },
      { id: 'l1_r1', type: 'resistor', designator: 'R1', anchorHole: 'C10', rotation: 0, params: { resistance: 220 } },
      { id: 'l1_d1', type: 'led', designator: 'D1', anchorHole: 'D13', rotation: 0, params: { color: 'red' } },
    ],
    starterWires: [
      { id: 'l1_w1', fromHole: 'TP10', toHole: 'A10', color: '#ef4444' },
    ],
    objectives: [
      {
        id: 'l1_obj1',
        textTh: 'ต่อสายไฟเชื่อมขา Cathode (-) ของ LED (คอลัมน์ 14) กลับไปยังรางลบ (TN)',
        check: (_c, wires) => wires.length >= 2,
      },
      {
        id: 'l1_obj2',
        textTh: 'ทำให้ LED D1 ติดสว่างอย่างปลอดภัยโดยไม่มีไฟฟ้าลัดวงจร',
        check: (_c, _w, sim) => {
          const led = Object.values(sim.componentStates).find((s) => s.type === 'led');
          return Boolean(led && (led.brightness ?? 0) > 0.3 && !led.isBurnedOut && !sim.isShortCircuit);
        },
      },
    ],
  },
  {
    id: 'lesson-2-ohms-law',
    number: 2,
    titleTh: 'กฎของโอห์มและการปกป้อง LED',
    titleEn: "Ohm's Law & Current Limiting",
    difficulty: 'เริ่มต้น (Beginner)',
    summaryTh:
      'วงจรนี้ต่อไฟ 5V เข้า LED โดยตรงจน LED ขาด! ใช้กฎของโอห์ม R = (Vs − Vf) / I เพื่อใส่ตัวต้านทาน (Resistor) จำกัดกระแสให้ปลอดภัย',
    theoryPointsTh: [
      'กฎของโอห์ม: V = I × R (แรงดัน = กระแส × ความต้านทาน)',
      'LED สีแดงมีแรงดันตกคร่อม Vf ≈ 1.9V และต้องการกระแสประมาณ 10–20 mA (ถ้าเกิน 35 mA จะขาดทันที)',
      'สำหรับไฟ 5V: R = (5V − 1.9V) / 0.015A ≈ 206Ω → ค่ามาตรฐานที่นิยมใช้คือ 220Ω หรือ 330Ω',
    ],
    hintTh:
      '1) คลิกสายไฟสีแดง (TP14 → A14) แล้วกด Delete เพื่อลบออก  2) เลือกตัวต้านทาน (Resistor 220Ω) มาวางที่ C11 (ขาจะเชื่อม C11 กับ C14)  3) ลากสายไฟจาก TP11 ไป A11',
    starterComponents: [
      { id: 'l2_v1', type: 'power_supply', designator: 'V1', anchorHole: 'TP2', rotation: 0, params: { voltage: 5 } },
      { id: 'l2_d1', type: 'led', designator: 'D1', anchorHole: 'D14', rotation: 0, params: { color: 'red' } },
    ],
    starterWires: [
      { id: 'l2_w1', fromHole: 'TP14', toHole: 'A14', color: '#ef4444' },
      { id: 'l2_w2', fromHole: 'E15', toHole: 'TN15', color: '#3b82f6' },
    ],
    objectives: [
      {
        id: 'l2_obj1',
        textTh: 'เพิ่มตัวต้านทาน (Resistor) เข้าไปในวงจรเพื่อจำกัดกระแส',
        check: (comps) => comps.some((c) => c.type === 'resistor'),
      },
      {
        id: 'l2_obj2',
        textTh: 'ทำให้ LED ติดสว่างด้วยกระแสที่ปลอดภัย (5–28 mA) และไม่ขาด',
        check: (_c, _w, sim) => {
          const led = Object.values(sim.componentStates).find((s) => s.type === 'led');
          return Boolean(
            led &&
              !led.isBurnedOut &&
              led.current >= 0.005 &&
              led.current <= 0.028 &&
              (led.brightness ?? 0) > 0.25
          );
        },
      },
    ],
  },
  {
    id: 'lesson-3-switches',
    number: 3,
    titleTh: 'สวิตช์และการควบคุมเอาต์พุต',
    titleEn: 'Switches & Buzzer Control',
    difficulty: 'เริ่มต้น (Beginner)',
    summaryTh:
      'เรียนรู้การควบคุมเปิด-ปิดวงจรด้วยสวิตช์เลื่อน (Slide Switch) และต่อบัซเซอร์ (Active Buzzer) เพื่อสร้างสัญญาณเตือน',
    theoryPointsTh: [
      'สวิตช์ (Switch) ทำหน้าที่ตัดหรือต่อเส้นทางการไหลของกระแสไฟฟ้า เมื่อเปิด (OFF) ความต้านทานจะเป็นอนันต์',
      'คลิกที่โมเดล 3D ของสวิตช์เลื่อนหรือปุ่มกดได้โดยตรงเพื่อทดสอบการเปิด-ปิดวงจรแบบ Real-time',
      'Active Buzzer มีขั้วบวก (+) และลบ (-) เมื่อได้รับไฟ ≥ 2.5V จะส่งเสียงสัญญาณเตือนทันที',
    ],
    hintTh:
      '1) คลิกที่ตัวสวิตช์เลื่อน SW1 บนบอร์ด 3D เพื่อเปิดไฟ LED  2) หยิบ Active Buzzer มาวางที่แถว G18 (ขา + ที่ G18, ขา - ที่ G20) แล้วลากสายจาก F18 ไปยัง TP18 (หรือขาออกสวิตช์ E10) และ F20 ไป TN20',
    starterComponents: [
      { id: 'l3_v1', type: 'power_supply', designator: 'V1', anchorHole: 'TP2', rotation: 0, params: { voltage: 5 } },
      { id: 'l3_sw1', type: 'switch', designator: 'SW1', anchorHole: 'C8', rotation: 0, params: { closed: false } },
      { id: 'l3_r1', type: 'resistor', designator: 'R1', anchorHole: 'D10', rotation: 0, params: { resistance: 220 } },
      { id: 'l3_d1', type: 'led', designator: 'D1', anchorHole: 'C13', rotation: 0, params: { color: 'green' } },
    ],
    starterWires: [
      { id: 'l3_w1', fromHole: 'TP8', toHole: 'A8', color: '#ef4444' },
      { id: 'l3_w2', fromHole: 'A14', toHole: 'TN14', color: '#3b82f6' },
    ],
    objectives: [
      {
        id: 'l3_obj1',
        textTh: 'คลิกเปิดสวิตช์เลื่อน SW1 เพื่อทำให้ LED สีเขียวติดสว่าง',
        check: (_c, _w, sim) => {
          const led = Object.values(sim.componentStates).find((s) => s.type === 'led');
          return Boolean(led && (led.brightness ?? 0) > 0.3 && !led.isBurnedOut);
        },
      },
      {
        id: 'l3_obj2',
        textTh: 'ต่อ Active Buzzer เข้ากับแหล่งจ่ายไฟจนส่งเสียงทำงาน',
        check: (_c, _w, sim) =>
          Object.values(sim.componentStates).some((s) => s.type === 'buzzer' && s.isBuzzing),
      },
    ],
  },
  {
    id: 'lesson-4-series-parallel',
    number: 4,
    titleTh: 'วงจรอนุกรมและวงจรขนาน',
    titleEn: 'Series vs. Parallel Circuits',
    difficulty: 'เริ่มต้น (Beginner)',
    summaryTh:
      'ทำความเข้าใจความแตกต่างระหว่างการต่ออนุกรม (แบ่งแรงดัน) และการต่อขนาน (แรงดันเท่ากันทุกกิ่ง) โดยต่อ LED 2 ดวงให้สว่างพร้อมกัน',
    theoryPointsTh: [
      'วงจรอนุกรม (Series): กระแสไหลเท่ากันทุกตัว แต่แรงดันจะถูกแบ่งกัน (ถ้าต่อ LED น้ำเงิน 3.1V อนุกรม 2 ดวงบนไฟ 5V จะไม่ติดเพราะต้องการ 6.2V)',
      'วงจรขนาน (Parallel): ทุกกิ่งได้รับแรงดันเต็ม 5V เท่ากัน ทำให้ต่อ LED ต่างสีพร้อมกันได้อย่างอิสระ',
      'กฎสำคัญในการออกแบบวงจรจริง: LED แต่ละกิ่งขนานควรมีตัวต้านทานจำกัดกระแสเป็นของตัวเอง!',
    ],
    hintTh:
      'สร้างกิ่งที่ 2 ขนานกัน: วางตัวต้านทาน R2 (220Ω) ที่ C17 (เชื่อม C17–C20), วาง LED D2 ที่ D20 (เชื่อม D20–D21), ลากสาย TP17 → A17 และ A21 → TN21',
    starterComponents: [
      { id: 'l4_v1', type: 'power_supply', designator: 'V1', anchorHole: 'TP2', rotation: 0, params: { voltage: 5 } },
      { id: 'l4_r1', type: 'resistor', designator: 'R1', anchorHole: 'C8', rotation: 0, params: { resistance: 220 } },
      { id: 'l4_d1', type: 'led', designator: 'D1', anchorHole: 'D11', rotation: 0, params: { color: 'red' } },
    ],
    starterWires: [
      { id: 'l4_w1', fromHole: 'TP8', toHole: 'A8', color: '#ef4444' },
      { id: 'l4_w2', fromHole: 'A12', toHole: 'TN12', color: '#3b82f6' },
    ],
    objectives: [
      {
        id: 'l4_obj1',
        textTh: 'มีตัวต้านทานอย่างน้อย 2 ตัว และ LED อย่างน้อย 2 ดวงบนบอร์ด',
        check: (comps) =>
          comps.filter((c) => c.type === 'resistor').length >= 2 &&
          comps.filter((c) => c.type === 'led').length >= 2,
      },
      {
        id: 'l4_obj2',
        textTh: 'ทำให้ LED อย่างน้อย 2 ดวงติดสว่างพร้อมกันอย่างปลอดภัย',
        check: (_c, _w, sim) => {
          const litLeds = Object.values(sim.componentStates).filter(
            (s) => s.type === 'led' && (s.brightness ?? 0) > 0.25 && !s.isBurnedOut
          );
          return litLeds.length >= 2 && !sim.isShortCircuit;
        },
      },
    ],
  },
  {
    id: 'lesson-5-potentiometer',
    number: 5,
    titleTh: 'ตัวแบ่งแรงดันและ Potentiometer',
    titleEn: 'Voltage Divider & LED Dimmer',
    difficulty: 'ปานกลาง (Intermediate)',
    summaryTh:
      'เรียนรู้หลักการ Voltage Divider ด้วยตัวต้านทานปรับค่าได้ (Potentiometer) เพื่อปรับแรงดันและหรี่ความสว่างของ LED แบบต่อเนื่อง',
    theoryPointsTh: [
      'Potentiometer ประกอบด้วยตัวต้านทาน 2 ช่วงแบ่งด้วยขากลาง (Wiper): Vout = Vin × R2 / (R1 + R2)',
      'วงจรนี้ถูกตั้งค่าเริ่มต้นไว้ที่ 85% ทำให้แรงดันขา Wiper ต่ำกว่า Vf ของ LED',
      'คลิกเลือก Potentiometer RV1 แล้วเลื่อนแถบปรับค่าในแผงขวา (Inspector) พร้อมสังเกตแรงดัน V ที่เปลี่ยนไป',
    ],
    hintTh:
      'คลิกที่ตัวต้านทานปรับค่าได้ RV1 บนบอร์ด จากนั้นในแถบ Inspector ด้านขวา ให้เลื่อนสไลเดอร์ตำแหน่งหมุนลงมาที่ประมาณ 10% – 30% เพื่อให้แรงดันที่ขากลางสูงขึ้นจน LED สว่าง',
    starterComponents: [
      { id: 'l5_v1', type: 'power_supply', designator: 'V1', anchorHole: 'TP2', rotation: 0, params: { voltage: 5 } },
      {
        id: 'l5_rv1',
        type: 'potentiometer',
        designator: 'RV1',
        anchorHole: 'C10',
        rotation: 0,
        params: { resistance: 1000, position: 0.85 },
      },
      { id: 'l5_r1', type: 'resistor', designator: 'R1', anchorHole: 'E11', rotation: 0, params: { resistance: 150 } },
      { id: 'l5_d1', type: 'led', designator: 'D1', anchorHole: 'C14', rotation: 0, params: { color: 'yellow' } },
    ],
    starterWires: [
      { id: 'l5_w1', fromHole: 'TP10', toHole: 'A10', color: '#ef4444' },
      { id: 'l5_w2', fromHole: 'A12', toHole: 'TN12', color: '#3b82f6' },
      { id: 'l5_w3', fromHole: 'A15', toHole: 'TN15', color: '#3b82f6' },
    ],
    objectives: [
      {
        id: 'l5_obj1',
        textTh: 'ปรับค่า Potentiometer RV1 จนแรงดันที่ขากลาง (Wiper) มากกว่า 3.0V',
        check: (_c, _w, sim) => {
          const pot = Object.values(sim.componentStates).find((s) => s.type === 'potentiometer');
          return Boolean(pot && (pot.pinVoltages.wiper ?? 0) >= 3.0);
        },
      },
      {
        id: 'l5_obj2',
        textTh: 'ทำให้ LED สีเหลืองสว่างขึ้นอย่างปลอดภัย',
        check: (_c, _w, sim) => {
          const led = Object.values(sim.componentStates).find((s) => s.type === 'led');
          return Boolean(led && (led.brightness ?? 0) > 0.35 && !led.isBurnedOut);
        },
      },
    ],
  },
  {
    id: 'lesson-6-capacitor-rc',
    number: 6,
    titleTh: 'ตัวเก็บประจุและวงจร RC',
    titleEn: 'Capacitor & RC Delay Circuit',
    difficulty: 'ปานกลาง (Intermediate)',
    summaryTh:
      'ทดลองต่อตัวเก็บประจุ (Capacitor) เพื่อสะสมพลังงานไฟฟ้าและทำให้ LED ค่อยๆ หรี่ดับลงเมื่อปล่อยปุ่มกด',
    theoryPointsTh: [
      'ตัวเก็บประจุ (Capacitor) ทำหน้าที่คล้ายแบตเตอรี่ขนาดจิ๋วที่ชาร์จและคายประจุได้รวดเร็ว',
      'ค่าคงที่เวลา τ = R × C ยิ่งค่าความจุ (µF) มาก LED จะยิ่งติดค้างนานขึ้นหลังปล่อยสวิตช์',
      'ในงานออกแบบ PCB จริง ตัวเก็บประจุยังใช้เป็น Decoupling Capacitor ช่วยกรองไฟเลี้ยงให้ชิปทำงานเสถียร',
    ],
    hintTh:
      '1) วาง Capacitor (470µF) ที่แถว G9 (ขา + ที่ G9, ขา - ที่ G10)  2) ลากสายจาก E9 → F9 และ J10 → TN10  3) คลิกกดปุ่ม SW1 เพื่อชาร์จไฟเข้า Capacitor แล้วสังเกตค่าแรงดัน!',
    starterComponents: [
      { id: 'l6_v1', type: 'power_supply', designator: 'V1', anchorHole: 'TP2', rotation: 0, params: { voltage: 5 } },
      { id: 'l6_sw1', type: 'button', designator: 'SW1', anchorHole: 'C7', rotation: 0, params: { pressed: false } },
      { id: 'l6_r1', type: 'resistor', designator: 'R1', anchorHole: 'C9', rotation: 0, params: { resistance: 220 } },
      { id: 'l6_d1', type: 'led', designator: 'D1', anchorHole: 'D12', rotation: 0, params: { color: 'blue' } },
    ],
    starterWires: [
      { id: 'l6_w1', fromHole: 'TP7', toHole: 'A7', color: '#ef4444' },
      { id: 'l6_w2', fromHole: 'A13', toHole: 'TN13', color: '#3b82f6' },
    ],
    objectives: [
      {
        id: 'l6_obj1',
        textTh: 'ต่อตัวเก็บประจุ (Capacitor) เข้าไปในวงจรและเก็บประจุได้อย่างน้อย 2.0V',
        check: (_c, _w, sim) =>
          Object.values(sim.componentStates).some(
            (s) => s.type === 'capacitor' && (s.capacitorVoltage ?? 0) >= 2.0
          ),
      },
      {
        id: 'l6_obj2',
        textTh: 'ทำให้ LED สีน้ำเงินติดสว่างจากวงจร RC',
        check: (_c, _w, sim) => {
          const led = Object.values(sim.componentStates).find((s) => s.type === 'led');
          return Boolean(led && (led.brightness ?? 0) > 0.15 && !led.isBurnedOut);
        },
      },
    ],
  },
  {
    id: 'lesson-7-transistor',
    number: 7,
    titleTh: 'ทรานซิสเตอร์สวิตช์ (NPN)',
    titleEn: 'NPN Transistor Switching',
    difficulty: 'ปานกลาง (Intermediate)',
    summaryTh:
      'ใช้ทรานซิสเตอร์ NPN (2N2222) เพื่อนำกระแสสัญญาณเล็กๆ ที่ขา Base (B) มาควบคุมการเปิด-ปิดโหลด LED ที่ขา Collector (C) → Emitter (E)',
    theoryPointsTh: [
      'ทรานซิสเตอร์ NPN เปรียบเหมือนสวิตช์อิเล็กทรอนิกส์ที่ควบคุมด้วยไฟฟ้า: เมื่อ Vbe ≥ 0.7V กระแสจะไหลจาก C ไป E ได้',
      'กระแสขา Base เพียง ~0.4 mA (ผ่านตัวต้านทาน 10kΩ) สามารถสั่งเปิดโหลด LED ที่กินกระแส ~15 mA ได้สบาย (อัตราขยาย β ≈ 100)',
      'นี่คือวงจรพื้นฐานที่ใช้ต่อกับขา GPIO ของ Arduino / ESP32 เพื่อขับรีเลย์ มอเตอร์ หรือหลอดไฟกำลังสูง',
    ],
    hintTh:
      '1) ลากสายไฟจากปลายตัวต้านทานฐาน R2 (รู E14) ไปเข้าขา Base ของทรานซิสเตอร์ Q1 (รู F18)  2) คลิกสวิตช์เลื่อน SW1 เพื่อป้อนสัญญาณเข้าขา Base!',
    starterComponents: [
      { id: 'l7_v1', type: 'power_supply', designator: 'V1', anchorHole: 'TP2', rotation: 0, params: { voltage: 5 } },
      { id: 'l7_sw1', type: 'switch', designator: 'SW1', anchorHole: 'C9', rotation: 0, params: { closed: false } },
      { id: 'l7_r2', type: 'resistor', designator: 'R2', anchorHole: 'C11', rotation: 0, params: { resistance: 10000 } },
      { id: 'l7_r1', type: 'resistor', designator: 'R1', anchorHole: 'C16', rotation: 0, params: { resistance: 220 } },
      { id: 'l7_d1', type: 'led', designator: 'D1', anchorHole: 'D19', rotation: 0, params: { color: 'red' } },
      { id: 'l7_q1', type: 'npn_transistor', designator: 'Q1', anchorHole: 'H17', rotation: 0, params: { beta: 100 } },
    ],
    starterWires: [
      { id: 'l7_w1', fromHole: 'TP9', toHole: 'A9', color: '#eab308' },
      { id: 'l7_w2', fromHole: 'TP16', toHole: 'A16', color: '#ef4444' },
      { id: 'l7_w3', fromHole: 'A20', toHole: 'F19', color: '#22c55e' },
      { id: 'l7_w4', fromHole: 'J17', toHole: 'TN17', color: '#3b82f6' },
    ],
    objectives: [
      {
        id: 'l7_obj1',
        textTh: 'ต่อสายสัญญาณเข้าขา Base ของทรานซิสเตอร์ Q1 และเปิดสวิตช์ SW1 จนทรานซิสเตอร์นำกระแส',
        check: (_c, _w, sim) =>
          Object.values(sim.componentStates).some(
            (s) =>
              s.type === 'npn_transistor' &&
              (s.transistorMode === 'saturation' || s.transistorMode === 'active')
          ),
      },
      {
        id: 'l7_obj2',
        textTh: 'ทำให้ LED D1 ที่ขา Collector ติดสว่างผ่านการควบคุมของทรานซิสเตอร์',
        check: (_c, _w, sim) => {
          const led = Object.values(sim.componentStates).find((s) => s.type === 'led');
          return Boolean(led && (led.brightness ?? 0) > 0.3 && !led.isBurnedOut);
        },
      },
    ],
  },
  {
    id: 'lesson-8-pcb-bridge',
    number: 8,
    titleTh: 'จาก Breadboard สู่ Schematic & PCB',
    titleEn: 'Bridge to Schematic & PCB Design',
    difficulty: 'พร้อมต่อยอด PCB (Advanced)',
    summaryTh:
      'เรียนรู้การแปลงวงจรต้นแบบบน Breadboard ให้กลายเป็น Netlist, รายการ BOM/Footprint และผังวงจร Schematic 2D เพื่อเตรียมพร้อมสำหรับการออกแบบแผ่น PCB จริง',
    theoryPointsTh: [
      'ในงานออกแบบ PCB ทุกจุดที่ต่อถึงกันด้วยสายไฟจะถูกเรียกว่า "โหนดไฟฟ้า (Net)" เช่น VCC, GND, NET_1',
      'อุปกรณ์แต่ละตัวจะมีขนาดขาจริงบนแผ่น PCB เรียกว่า "Footprint" เช่น AXIAL-0.4 (ตัวต้านทาน), LED-5MM, TO-92',
      'หลักการออกแบบ PCB ที่ดี: ควรใส่ Decoupling Capacitor (เช่น 100µF–470µF) คร่อมระหว่าง VCC กับ GND เพื่อลดสัญญาณรบกวน',
    ],
    hintTh:
      '1) เพิ่มตัวเก็บประจุ (Capacitor) คร่อมระหว่างรางไฟบวก TP กับรางไฟลบ TN (หรือวางบนแถวกลางแล้วลากสายไป TP/TN)  2) กดปุ่ม "Schematic & PCB Netlist" ที่แถบด้านบนเพื่อตรวจสอบผังวงจรและตาราง Footprint!',
    starterComponents: [
      { id: 'l8_v1', type: 'power_supply', designator: 'V1', anchorHole: 'TP2', rotation: 0, params: { voltage: 5 } },
      { id: 'l8_sw1', type: 'switch', designator: 'SW1', anchorHole: 'C8', rotation: 0, params: { closed: true } },
      { id: 'l8_r1', type: 'resistor', designator: 'R1', anchorHole: 'D10', rotation: 0, params: { resistance: 220 } },
      { id: 'l8_d1', type: 'led', designator: 'D1', anchorHole: 'C13', rotation: 0, params: { color: 'green' } },
    ],
    starterWires: [
      { id: 'l8_w1', fromHole: 'TP8', toHole: 'A8', color: '#ef4444' },
      { id: 'l8_w2', fromHole: 'A14', toHole: 'TN14', color: '#3b82f6' },
    ],
    objectives: [
      {
        id: 'l8_obj1',
        textTh: 'เพิ่มตัวเก็บประจุกรองไฟ (Decoupling Capacitor) อย่างน้อย 1 ตัวในวงจรโดยไม่เกิดคำเตือนผิดพลาด',
        check: (comps, _w, sim) =>
          comps.some((c) => c.type === 'capacitor') &&
          !sim.isShortCircuit &&
          sim.warnings.filter((w) => w.severity === 'error').length === 0,
      },
      {
        id: 'l8_obj2',
        textTh: 'เปิดหน้าต่าง "Schematic & PCB Netlist" เพื่อตรวจสอบ Netlist และ Footprint',
        check: (_c, _w, _sim, uiFlags) => uiFlags.openedSchematic,
      },
    ],
  },
];
