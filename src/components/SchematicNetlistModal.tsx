import { Cpu, Layers, X } from 'lucide-react';
import { COMPONENT_CATALOG, formatResistance } from '../catalog/components';
import { useLabStore } from '../store/useLabStore';

export function SchematicNetlistModal() {
  const isOpen = useLabStore((s) => s.isSchematicOpen);
  const setOpen = useLabStore((s) => s.setSchematicOpen);
  const components = useLabStore((s) => s.components);
  const simulation = useLabStore((s) => s.simulation);

  if (!isOpen) return null;

  const { nets } = simulation.netlist;

  const getValueLabel = (c: (typeof components)[number]) => {
    switch (c.type) {
      case 'power_supply':
        return `${c.params.voltage ?? 5}V DC`;
      case 'resistor':
        return formatResistance(Number(c.params.resistance ?? 220));
      case 'led':
        return `${String(c.params.color ?? 'red').toUpperCase()} LED`;
      case 'potentiometer':
        return `${formatResistance(Number(c.params.resistance ?? 1000))} (${Math.round(
          Number(c.params.position ?? 0.5) * 100
        )}%)`;
      case 'capacitor':
        return `${c.params.capacitance ?? 470} µF`;
      case 'npn_transistor':
        return '2N2222 NPN';
      case 'buzzer':
        return 'Active 5V';
      default:
        return 'SPST';
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-4xl max-h-[86vh] studio-panel rounded-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-5 py-3.5 bg-slate-900/95 border-b border-indigo-500/30 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Layers className="w-5 h-5 text-indigo-400" />
            <div>
              <h2 className="text-sm font-bold text-slate-100">
                Schematic 2D &amp; PCB Netlist Inspector (สะพานสู่การออกแบบ PCB)
              </h2>
              <p className="text-[11px] text-slate-400">
                แปลงวงจรจาก Breadboard 3D เป็นโหนดไฟฟ้า (Netlist) และรายการ Footprint อัตโนมัติแบบ Real-time
              </p>
            </div>
          </div>
          <button
            onClick={() => setOpen(false)}
            className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Auto-Generated 2D Schematic SVG */}
          <div className="rounded-xl bg-[#070b14] border border-slate-800 p-4 blueprint-grid-bg">
            <div className="text-xs font-semibold text-cyan-300 mb-3 flex items-center justify-between">
              <span>ผังวงจร 2D Schematic View (Auto-Layout)</span>
              <span className="font-mono text-[11px] text-slate-400">
                {components.length} Components • {nets.length} Electrical Nets
              </span>
            </div>

            {components.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-500">
                ยังไม่มีอุปกรณ์บน Breadboard ลองวางอุปกรณ์เพื่อดูผัง Schematic อัตโนมัติ
              </div>
            ) : (
              <div className="overflow-x-auto pb-1">
              <svg
                viewBox={`0 0 ${Math.max(640, components.length * 145 + 60)} 190`}
                className="min-w-[540px] w-full h-44"
              >
                {/* VCC Top Bus */}
                <line x1="20" y1="26" x2="98%" y2="26" stroke="#ef4444" strokeWidth="2" strokeDasharray="6 4" />
                <text x="24" y="18" fill="#f87171" fontSize="11" fontFamily="JetBrains Mono">
                  VCC RAIL
                </text>

                {/* GND Bottom Bus */}
                <line x1="20" y1="164" x2="98%" y2="164" stroke="#38bdf8" strokeWidth="2" strokeDasharray="6 4" />
                <text x="24" y="180" fill="#38bdf8" fontSize="11" fontFamily="JetBrains Mono">
                  GND RAIL (0.00V)
                </text>

                {components.map((c, idx) => {
                  const x = 75 + idx * 140;
                  const y = 95;
                  const spec = COMPONENT_CATALOG[c.type];
                  const pinNets = nets.filter((n) => n.pins.some((p) => p.componentId === c.id));
                  const hasVcc = pinNets.some((n) => n.name === 'VCC');
                  const hasGnd = pinNets.some((n) => n.name === 'GND');

                  return (
                    <g key={c.id}>
                      {hasVcc && <line x1={x} y1={26} x2={x} y2={y - 26} stroke="#ef4444" strokeWidth="1.5" />}
                      {hasGnd && <line x1={x} y1={y + 26} x2={x} y2={164} stroke="#38bdf8" strokeWidth="1.5" />}

                      <rect
                        x={x - 52}
                        y={y - 26}
                        width={104}
                        height={52}
                        rx={8}
                        fill="#0f172a"
                        stroke="#38bdf8"
                        strokeWidth={1.5}
                      />
                      <text
                        x={x}
                        y={y - 6}
                        textAnchor="middle"
                        fill="#e2e8f0"
                        fontSize="12"
                        fontWeight="bold"
                        fontFamily="JetBrains Mono"
                      >
                        {c.designator} • {spec.schematicSymbol}
                      </text>
                      <text
                        x={x}
                        y={y + 12}
                        textAnchor="middle"
                        fill="#38bdf8"
                        fontSize="10"
                        fontFamily="JetBrains Mono"
                      >
                        {getValueLabel(c)}
                      </text>
                    </g>
                  );
                })}
              </svg>
              </div>
            )}
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            {/* PCB Netlist Table */}
            <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-3.5 space-y-2.5">
              <div className="text-xs font-semibold text-slate-200">
                ตารางโหนดไฟฟ้า (Electrical Netlist)
              </div>
              <div className="space-y-1.5 max-h-56 overflow-y-auto">
                {nets.map((net) => (
                  <div
                    key={net.id}
                    className="p-2 rounded-lg bg-slate-950/90 border border-slate-800 text-[11px] font-mono space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`font-bold ${
                          net.name === 'VCC'
                            ? 'text-rose-400'
                            : net.name === 'GND'
                              ? 'text-sky-400'
                              : 'text-emerald-300'
                        }`}
                      >
                        {net.name}
                      </span>
                      <span className="text-slate-400">
                        {(simulation.netVoltages[net.id] ?? 0).toFixed(2)} V
                      </span>
                    </div>
                    <div className="text-slate-400">
                      {net.pins.length > 0
                        ? net.pins.map((p) => `${p.designator}.${p.pinName}`).join(' ── ')
                        : '(No pins)'}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* BOM & PCB Footprints Table */}
            <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-3.5 space-y-2.5">
              <div className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5 text-indigo-400" />
                รายการอุปกรณ์และ PCB Footprint (BOM)
              </div>
              <div className="max-h-56 overflow-y-auto">
                <table className="w-full text-left text-[11px]">
                  <thead className="text-slate-400 border-b border-slate-800">
                    <tr>
                      <th className="py-1.5">Ref</th>
                      <th className="py-1.5">อุปกรณ์</th>
                      <th className="py-1.5">ค่า</th>
                      <th className="py-1.5">PCB Footprint</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {components.map((c) => (
                      <tr key={c.id} className="text-slate-200">
                        <td className="py-1.5 font-mono text-cyan-300">{c.designator}</td>
                        <td className="py-1.5">{COMPONENT_CATALOG[c.type].nameTh}</td>
                        <td className="py-1.5 font-mono text-slate-300">{getValueLabel(c)}</td>
                        <td className="py-1.5 font-mono text-indigo-300">
                          {COMPONENT_CATALOG[c.type].pcbFootprint}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div className="rounded-xl bg-indigo-500/10 border border-indigo-400/30 p-3 text-xs text-indigo-200 leading-relaxed">
            <strong>พร้อมต่อยอดสู่ Phase 2 (PCB Layout Mode):</strong> ข้อมูล Netlist และ Footprint
            ชุดนี้เป็นมาตรฐานเดียวกับโปรแกรมออกแบบ PCB จริง (เช่น KiCad / EasyEDA) ซึ่งใน Phase 2
            จะนำตารางนี้ไปวางบนแผ่น PCB 2-Layer และลากลายทองแดง (Copper Trace) พร้อมตรวจ DRC ต่อได้ทันที
          </div>
        </div>
      </div>
    </div>
  );
}
