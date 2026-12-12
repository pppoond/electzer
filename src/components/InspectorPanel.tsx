import {
  AlertTriangle,
  Cpu,
  Gauge,
  Info,
  RotateCw,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import {
  COMPONENT_CATALOG,
  formatCurrent,
  formatPower,
  formatResistance,
  getResistorColorBands,
  LED_SPECS,
} from '../catalog/components';
import { useLabStore } from '../store/useLabStore';
import type { LedColor } from '../types/circuit';

const RESISTOR_PRESETS = [100, 220, 330, 470, 1000, 4700, 10000];
const VOLTAGE_PRESETS = [3.3, 5, 9, 12];
const CAP_PRESETS = [100, 220, 470, 1000];

export function InspectorPanel() {
  const components = useLabStore((s) => s.components);
  const wires = useLabStore((s) => s.wires);
  const selectedId = useLabStore((s) => s.selectedId);
  const hoveredHole = useLabStore((s) => s.hoveredHole);
  const simulation = useLabStore((s) => s.simulation);
  const updateComponentParam = useLabStore((s) => s.updateComponentParam);
  const toggleInteractiveComponent = useLabStore((s) => s.toggleInteractiveComponent);
  const rotateSelectedComponent = useLabStore((s) => s.rotateSelectedComponent);
  const deleteSelected = useLabStore((s) => s.deleteSelected);
  const mobileDrawer = useLabStore((s) => s.mobileDrawer);
  const setMobileDrawer = useLabStore((s) => s.setMobileDrawer);
  const isOpenMobile = mobileDrawer === 'inspector';

  const selectedComp = components.find((c) => c.id === selectedId);
  const selectedWire = wires.find((w) => w.id === selectedId);
  const compState = selectedComp ? simulation.componentStates[selectedComp.id] : undefined;

  const hoveredNetId = hoveredHole ? simulation.netlist.holeToNet[hoveredHole] : undefined;
  const hoveredNet = hoveredNetId
    ? simulation.netlist.nets.find((n) => n.id === hoveredNetId)
    : undefined;
  const hoveredVoltage = hoveredHole ? simulation.holeVoltages[hoveredHole] : undefined;

  return (
    <>
      {isOpenMobile && (
        <div
          onClick={() => setMobileDrawer('none')}
          className="lg:hidden fixed inset-0 bg-slate-950/50 backdrop-blur-[2px] z-30"
        />
      )}
      <aside
        className={`fixed lg:static inset-y-0 right-0 top-14 lg:top-0 w-80 max-w-[90vw] lg:w-72 shrink-0 bg-[#0c1220]/95 border-l border-cyan-500/15 flex flex-col h-[calc(100vh-3.5rem)] lg:h-full z-40 lg:z-20 overflow-y-auto p-3 space-y-3 transition-transform duration-200 ease-out ${
          isOpenMobile ? 'translate-x-0' : 'translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Mobile Drawer Header */}
        <div className="lg:hidden pb-2 border-b border-slate-800/80 flex items-center justify-between">
          <span className="text-xs font-bold text-slate-100">มัลติมิเตอร์ &amp; ปรับค่าอุปกรณ์</span>
          <button
            onClick={() => setMobileDrawer('none')}
            className="p-1 rounded-lg hover:bg-slate-800 text-slate-400"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      {/* Live Virtual Multimeter Probe */}
      <div className="rounded-xl bg-slate-950/90 border border-cyan-500/25 p-3 space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-cyan-300">
            <Gauge className="w-4 h-4" />
            มัลติมิเตอร์สด (Live Probe)
          </div>
          <span
            className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
              simulation.isShortCircuit
                ? 'bg-rose-500/20 text-rose-300'
                : simulation.hasPower
                  ? 'bg-emerald-500/20 text-emerald-300'
                  : 'bg-slate-800 text-slate-400'
            }`}
          >
            {simulation.isShortCircuit ? 'SHORT!' : simulation.hasPower ? 'POWER ON' : 'NO POWER'}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2 pt-1">
          <div className="bg-slate-900/90 rounded-lg p-2 border border-slate-800">
            <div className="text-[10px] text-slate-400">ตำแหน่งรู (Hole)</div>
            <div className="font-mono text-sm font-bold text-slate-100">
              {hoveredHole ?? '—'}
            </div>
            <div className="text-[10px] font-mono text-cyan-400/80 truncate">
              {hoveredNet ? hoveredNet.name : 'ชี้เมาส์บนรูเพื่อวัด'}
            </div>
          </div>
          <div className="bg-slate-900/90 rounded-lg p-2 border border-slate-800">
            <div className="text-[10px] text-slate-400">แรงดัน (Voltage)</div>
            <div className="font-mono text-sm font-bold text-cyan-300">
              {hoveredVoltage !== undefined ? `${hoveredVoltage.toFixed(2)} V` : '—'}
            </div>
            <div className="text-[10px] text-slate-400">เทียบกับ GND</div>
          </div>
        </div>
      </div>

      {/* Real-Time Warnings & Diagnostics */}
      {simulation.warnings.length > 0 && (
        <div className="space-y-2">
          {simulation.warnings.map((w) => (
            <div
              key={w.id}
              className={`rounded-xl p-2.5 border text-xs space-y-1 ${
                w.severity === 'error'
                  ? 'bg-rose-950/60 border-rose-500/50 text-rose-200'
                  : w.severity === 'warning'
                    ? 'bg-amber-950/50 border-amber-500/40 text-amber-200'
                    : 'bg-sky-950/50 border-sky-500/40 text-sky-200'
              }`}
            >
              <div className="font-semibold flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                {w.titleTh}
              </div>
              <div className="text-[11px] opacity-90 leading-relaxed">{w.messageTh}</div>
            </div>
          ))}
        </div>
      )}

      {/* Selected Component Inspector */}
      {selectedComp ? (
        <div className="rounded-xl bg-slate-900/80 border border-slate-700/80 p-3 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-mono text-xs font-bold px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300">
                  {selectedComp.designator}
                </span>
                <h3 className="text-xs font-semibold text-slate-100">
                  {COMPONENT_CATALOG[selectedComp.type].nameTh}
                </h3>
              </div>
              <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                {COMPONENT_CATALOG[selectedComp.type].nameEn}
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={rotateSelectedComponent}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
                title="หมุน 90° (R)"
              >
                <RotateCw className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={deleteSelected}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-900/60 text-rose-300"
                title="ลบอุปกรณ์ (Del)"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Live Electrical Readout */}
          {compState && (
            <div className="grid grid-cols-3 gap-1.5 bg-slate-950/70 p-2 rounded-lg border border-slate-800 text-center">
              <div>
                <div className="text-[10px] text-slate-400">แรงดัน ΔV</div>
                <div className="font-mono text-xs font-semibold text-cyan-300">
                  {compState.voltageDrop.toFixed(2)}V
                </div>
              </div>
              <div>
                <div className="text-[10px] text-slate-400">กระแส I</div>
                <div className="font-mono text-xs font-semibold text-amber-300">
                  {formatCurrent(compState.current)}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-slate-400">กำลัง P</div>
                <div className="font-mono text-xs font-semibold text-emerald-300">
                  {formatPower(compState.power)}
                </div>
              </div>
            </div>
          )}

          {/* Component-Specific Parameter Controls */}
          {selectedComp.type === 'power_supply' && (
            <div className="space-y-1.5">
              <label className="text-[11px] text-slate-300 font-medium">แรงดันไฟเลี้ยง (DC Voltage)</label>
              <div className="grid grid-cols-4 gap-1.5">
                {VOLTAGE_PRESETS.map((v) => (
                  <button
                    key={v}
                    onClick={() => updateComponentParam(selectedComp.id, 'voltage', v)}
                    className={`py-1.5 rounded-lg font-mono text-xs border transition ${
                      Number(selectedComp.params.voltage) === v
                        ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {v}V
                  </button>
                ))}
              </div>
            </div>
          )}

          {selectedComp.type === 'resistor' && (() => {
            const ohms = Number(selectedComp.params.resistance ?? 220);
            const bands = getResistorColorBands(ohms);
            return (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-slate-300">ค่าความต้านทาน</span>
                  <span className="font-mono text-xs font-bold text-cyan-300">
                    {formatResistance(ohms)}
                  </span>
                </div>
                {/* 4-Band Color Code Preview */}
                <div className="h-6 rounded-md bg-[#d6b485] flex items-center justify-center gap-3 px-4 border border-slate-700">
                  {bands.map((hex, i) => (
                    <span
                      key={i}
                      className="w-2.5 h-full block shadow-sm"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
                <div className="flex flex-wrap gap-1">
                  {RESISTOR_PRESETS.map((val) => (
                    <button
                      key={val}
                      onClick={() => updateComponentParam(selectedComp.id, 'resistance', val)}
                      className={`px-2 py-1 rounded text-[11px] font-mono border transition ${
                        ohms === val
                          ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {formatResistance(val)}
                    </button>
                  ))}
                </div>
              </div>
            );
          })()}

          {selectedComp.type === 'led' && (
            <div className="space-y-1.5">
              <label className="text-[11px] text-slate-300 font-medium">สีของ LED (LED Color)</label>
              <div className="space-y-1">
                {(Object.keys(LED_SPECS) as LedColor[]).map((color) => (
                  <button
                    key={color}
                    onClick={() => updateComponentParam(selectedComp.id, 'color', color)}
                    className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs border transition ${
                      selectedComp.params.color === color
                        ? 'bg-cyan-500/20 border-cyan-400/60 text-slate-100'
                        : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <span
                      className="w-3 h-3 rounded-full shrink-0"
                      style={{ backgroundColor: LED_SPECS[color].hex }}
                    />
                    {LED_SPECS[color].labelTh}
                  </button>
                ))}
              </div>
            </div>
          )}

          {(selectedComp.type === 'switch' || selectedComp.type === 'button') && (
            <button
              onClick={() => toggleInteractiveComponent(selectedComp.id)}
              className="w-full py-2 rounded-lg text-xs font-semibold bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/50 text-cyan-200 transition"
            >
              {selectedComp.type === 'switch'
                ? selectedComp.params.closed
                  ? 'สถานะ: เปิดวงจร (ON) — คลิกเพื่อปิด'
                  : 'สถานะ: ปิดวงจร (OFF) — คลิกเพื่อเปิด'
                : selectedComp.params.pressed
                  ? 'สถานะ: กดค้างอยู่ (PRESSED) — คลิกเพื่อปล่อย'
                  : 'สถานะ: ปล่อยปุ่ม (RELEASED) — คลิกเพื่อกด'}
            </button>
          )}

          {selectedComp.type === 'potentiometer' && (() => {
            const pos = Number(selectedComp.params.position ?? 0.5);
            return (
              <div className="space-y-2">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300">ตำแหน่งหมุน (Wiper)</span>
                  <span className="font-mono text-cyan-300">{Math.round(pos * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0.02}
                  max={0.98}
                  step={0.02}
                  value={pos}
                  onChange={(e) =>
                    updateComponentParam(selectedComp.id, 'position', Number(e.target.value))
                  }
                  className="w-full accent-cyan-400"
                />
                <div className="text-[11px] font-mono text-slate-400 flex justify-between">
                  <span>Wiper V: {(compState?.pinVoltages.wiper ?? 0).toFixed(2)}V</span>
                  <span>Total: {formatResistance(Number(selectedComp.params.resistance ?? 1000))}</span>
                </div>
              </div>
            );
          })()}

          {selectedComp.type === 'capacitor' && (() => {
            const cap = Number(selectedComp.params.capacitance ?? 470);
            return (
              <div className="space-y-2">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300">ค่าความจุ (Capacitance)</span>
                  <span className="font-mono text-cyan-300">{cap} µF</span>
                </div>
                <div className="grid grid-cols-4 gap-1">
                  {CAP_PRESETS.map((v) => (
                    <button
                      key={v}
                      onClick={() => updateComponentParam(selectedComp.id, 'capacitance', v)}
                      className={`py-1 rounded font-mono text-[11px] border ${
                        cap === v
                          ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                          : 'bg-slate-950 border-slate-800 text-slate-400'
                      }`}
                    >
                      {v}µF
                    </button>
                  ))}
                </div>
                <div className="text-[11px] font-mono text-emerald-300">
                  แรงดันสะสม (Stored): {(compState?.capacitorVoltage ?? 0).toFixed(2)} V
                </div>
              </div>
            );
          })()}

          {selectedComp.type === 'npn_transistor' && (
            <div className="text-xs bg-slate-950/80 p-2 rounded-lg border border-slate-800 space-y-1 font-mono">
              <div className="flex justify-between">
                <span className="text-slate-400">Mode:</span>
                <span className="text-cyan-300 uppercase">{compState?.transistorMode ?? 'cutoff'}</span>
              </div>
              <div className="flex justify-between text-[11px]">
                <span className="text-slate-400">E / B / C:</span>
                <span className="text-slate-200">
                  {(compState?.pinVoltages.emitter ?? 0).toFixed(1)}V /{' '}
                  {(compState?.pinVoltages.base ?? 0).toFixed(1)}V /{' '}
                  {(compState?.pinVoltages.collector ?? 0).toFixed(1)}V
                </span>
              </div>
            </div>
          )}

          {/* PCB Footprint & Tip */}
          <div className="pt-2 border-t border-slate-800 space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-slate-400 flex items-center gap-1">
                <Cpu className="w-3 h-3 text-indigo-400" />
                PCB Footprint
              </span>
              <span className="font-mono text-indigo-300 bg-indigo-500/15 px-1.5 py-0.5 rounded">
                {COMPONENT_CATALOG[selectedComp.type].pcbFootprint}
              </span>
            </div>
            <div className="text-[11px] text-slate-400 leading-relaxed flex gap-1.5">
              <Info className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
              <span>{COMPONENT_CATALOG[selectedComp.type].tipTh}</span>
            </div>
          </div>
        </div>
      ) : selectedWire ? (
        <div className="rounded-xl bg-slate-900/80 border border-slate-700/80 p-3 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="text-xs font-semibold text-slate-100 flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-amber-400" />
              สายไฟจัมเปอร์ (Jumper Wire)
            </div>
            <button
              onClick={deleteSelected}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-900/60 text-rose-300"
              title="ลบสายไฟ"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="font-mono text-xs text-cyan-300 bg-slate-950 p-2 rounded-lg border border-slate-800">
            {selectedWire.fromHole} ⟷ {selectedWire.toHole}
          </div>
          <div className="text-[11px] text-slate-400">
            กระแสไหลผ่าน:{' '}
            <span className="font-mono text-amber-300">
              {formatCurrent(simulation.wireCurrents[selectedWire.id] ?? 0)}
            </span>
          </div>
        </div>
      ) : (
        <div className="rounded-xl bg-slate-900/40 border border-slate-800/80 p-3 text-xs text-slate-400 space-y-2 leading-relaxed">
          <div className="font-semibold text-slate-200">คำแนะนำการใช้งาน 3D Studio</div>
          <ul className="list-disc pl-4 space-y-1 text-[11px]">
            <li>คลิกที่อุปกรณ์บนบอร์ดเพื่อปรับค่า (เช่น ค่าโอห์ม, สี LED, ปรับ Potentiometer)</li>
            <li>คลิกที่สวิตช์หรือปุ่มกดบนบอร์ด 3D เพื่อเปิด-ปิดได้ทันที</li>
            <li>ลากเมาส์ขวา/ซ้ายเพื่อหมุนมุมมอง Bird&apos;s-Eye และเลื่อนลูกกลิ้งเพื่อซูม</li>
            <li>ชี้เมาส์บนรู Breadboard เพื่อดูแถบเชื่อมต่อภายในและวัดแรงดันสด</li>
          </ul>
        </div>
      )}
    </aside>
    </>
  );
}
