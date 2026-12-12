import { Cable, MousePointer2, RotateCw, Trash2, X } from 'lucide-react';
import { COMPONENT_LIST } from '../catalog/components';
import { useLabStore } from '../store/useLabStore';
import type { ComponentType } from '../types/circuit';
import { ComponentThumbnail } from './ComponentThumbnail';

const WIRE_COLORS = [
  { hex: '#ef4444', label: 'แดง (VCC)' },
  { hex: '#3b82f6', label: 'ฟ้า (GND)' },
  { hex: '#22c55e', label: 'เขียว' },
  { hex: '#eab308', label: 'เหลือง' },
  { hex: '#f97316', label: 'ส้ม' },
  { hex: '#a855f7', label: 'ม่วง' },
  { hex: '#e2e8f0', label: 'ขาว' },
];

const CATEGORY_ORDER: Array<{ key: string; labelTh: string }> = [
  { key: 'power', labelTh: 'แหล่งจ่ายไฟ (Power)' },
  { key: 'passive', labelTh: 'อุปกรณ์พื้นฐาน (Passive)' },
  { key: 'output', labelTh: 'เอาต์พุต (Output)' },
  { key: 'control', labelTh: 'สวิตช์และควบคุม (Control)' },
  { key: 'semiconductor', labelTh: 'สารกึ่งตัวนำ (Semiconductor)' },
];

export function ComponentPalette() {
  const toolMode = useLabStore((s) => s.toolMode);
  const setToolMode = useLabStore((s) => s.setToolMode);
  const placingType = useLabStore((s) => s.placingType);
  const startPlacing = useLabStore((s) => s.startPlacing);
  const wireColor = useLabStore((s) => s.wireColor);
  const setWireColor = useLabStore((s) => s.setWireColor);
  const rotateSelectedComponent = useLabStore((s) => s.rotateSelectedComponent);
  const deleteSelected = useLabStore((s) => s.deleteSelected);
  const selectedId = useLabStore((s) => s.selectedId);
  const mobileDrawer = useLabStore((s) => s.mobileDrawer);
  const setMobileDrawer = useLabStore((s) => s.setMobileDrawer);
  const isOpenMobile = mobileDrawer === 'palette';

  return (
    <>
      {isOpenMobile && (
        <div
          onClick={() => setMobileDrawer('none')}
          className="lg:hidden fixed inset-0 bg-slate-950/50 backdrop-blur-[2px] z-30"
        />
      )}
      <aside
        className={`fixed lg:static inset-y-0 left-0 top-14 lg:top-0 w-72 lg:w-64 shrink-0 bg-[#0c1220]/95 border-r border-cyan-500/15 flex flex-col h-[calc(100vh-3.5rem)] lg:h-full z-40 lg:z-20 overflow-hidden transition-transform duration-200 ease-out ${
          isOpenMobile ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Mobile Drawer Header */}
        <div className="lg:hidden px-3 py-2.5 border-b border-slate-800/80 flex items-center justify-between">
          <span className="text-xs font-bold text-slate-100">คลังอุปกรณ์ &amp; เครื่องมือ</span>
          <button
            onClick={() => setMobileDrawer('none')}
            className="p-1 rounded-lg hover:bg-slate-800 text-slate-400"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      {/* Quick Workbench Tools */}
      <div className="p-3 border-b border-slate-800/80 space-y-2.5">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          เครื่องมือ (Tools)
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            onClick={() => setToolMode('select')}
            className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-medium border transition ${
              toolMode === 'select'
                ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200'
                : 'bg-slate-900/80 border-slate-800 text-slate-300 hover:border-slate-700'
            }`}
          >
            <MousePointer2 className="w-3.5 h-3.5" />
            เลือก (V)
          </button>
          <button
            onClick={() => setToolMode('wire')}
            className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-medium border transition ${
              toolMode === 'wire'
                ? 'bg-amber-500/20 border-amber-400/50 text-amber-200'
                : 'bg-slate-900/80 border-slate-800 text-slate-300 hover:border-slate-700'
            }`}
          >
            <Cable className="w-3.5 h-3.5" />
            สายไฟ (W)
          </button>
        </div>

        {/* Action Shortcuts */}
        <div className="grid grid-cols-2 gap-1.5">
          <button
            onClick={rotateSelectedComponent}
            className="flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-[11px] bg-slate-900/80 border border-slate-800 text-slate-300 hover:border-cyan-500/40 transition"
          >
            <RotateCw className="w-3.5 h-3.5" />
            หมุน 90° (R)
          </button>
          <button
            onClick={deleteSelected}
            disabled={!selectedId}
            className="flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-[11px] bg-slate-900/80 border border-slate-800 text-rose-300 hover:border-rose-500/40 disabled:opacity-35 transition"
          >
            <Trash2 className="w-3.5 h-3.5" />
            ลบ (Del)
          </button>
        </div>

        {/* Wire Color Picker */}
        <div>
          <div className="text-[11px] text-slate-400 mb-1.5">สีสายไฟจัมเปอร์ (Wire Color)</div>
          <div className="flex items-center gap-1.5">
            {WIRE_COLORS.map((c) => (
              <button
                key={c.hex}
                onClick={() => setWireColor(c.hex)}
                title={c.label}
                className={`w-6 h-6 rounded-full border-2 transition-transform ${
                  wireColor === c.hex && toolMode === 'wire'
                    ? 'scale-115 border-white shadow-md shadow-cyan-500/40'
                    : 'border-slate-700 hover:scale-105'
                }`}
                style={{ backgroundColor: c.hex }}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Component Library */}
      <div className="flex-1 overflow-y-auto p-3 space-y-4">
        <div className="text-[11px] text-slate-400 leading-relaxed bg-cyan-500/5 border border-cyan-500/15 rounded-lg p-2">
          คลิกเลือกอุปกรณ์ด้านล่าง แล้วนำไปคลิกวางลงบนรู Breadboard 3D ได้ทันที (กด <kbd className="font-mono text-cyan-300">R</kbd> เพื่อหมุน)
        </div>

        {CATEGORY_ORDER.map((cat) => {
          const items = COMPONENT_LIST.filter((i) => i.category === cat.key);
          if (items.length === 0) return null;
          return (
            <div key={cat.key} className="space-y-1.5">
              <div className="text-[11px] font-semibold text-slate-400 tracking-wide">
                {cat.labelTh}
              </div>
              <div className="space-y-1.5">
                {items.map((item) => {
                  const isActive = toolMode === 'place' && placingType === item.type;
                  return (
                    <button
                      key={item.type}
                      onClick={() => startPlacing(item.type as ComponentType)}
                      className={`w-full text-left p-2 rounded-xl border transition group flex items-center gap-2.5 ${
                        isActive
                          ? 'bg-cyan-500/20 border-cyan-400/60 shadow-md shadow-cyan-500/15'
                          : 'bg-slate-900/60 border-slate-800/90 hover:border-cyan-500/35 hover:bg-slate-900'
                      }`}
                    >
                      <div className="w-11 h-11 rounded-lg bg-slate-950/90 border border-slate-800/80 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                        <ComponentThumbnail type={item.type as ComponentType} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="text-xs font-semibold text-slate-100 group-hover:text-cyan-200 truncate">
                            {item.nameTh}
                          </span>
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 shrink-0">
                            {item.refPrefix}
                          </span>
                        </div>
                        <div className="text-[10.5px] font-mono text-cyan-400/80 truncate mt-0.5">
                          {item.nameEn}
                        </div>
                        <div className="text-[10.5px] text-slate-400 mt-0.5 line-clamp-1 leading-snug">
                          {item.shortDescTh}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </aside>
    </>
  );
}
