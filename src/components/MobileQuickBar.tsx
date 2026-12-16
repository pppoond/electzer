import {
  Cable,
  Camera,
  Gauge,
  MousePointer2,
  Package,
  RotateCw,
  Trash2,
} from 'lucide-react';
import { useLabStore, type CameraPreset } from '../store/useLabStore';

const CAM_ORDER: CameraPreset[] = ['birdseye', 'top', 'isometric'];

export function MobileQuickBar() {
  const toolMode = useLabStore((s) => s.toolMode);
  const setToolMode = useLabStore((s) => s.setToolMode);
  const rotateSelectedComponent = useLabStore((s) => s.rotateSelectedComponent);
  const deleteSelected = useLabStore((s) => s.deleteSelected);
  const selectedId = useLabStore((s) => s.selectedId);
  const cameraPreset = useLabStore((s) => s.cameraPreset);
  const setCameraPreset = useLabStore((s) => s.setCameraPreset);
  const mobileDrawer = useLabStore((s) => s.mobileDrawer);
  const setMobileDrawer = useLabStore((s) => s.setMobileDrawer);
  const warningsCount = useLabStore((s) => s.simulation.warnings.length);

  const cycleCamera = () => {
    const idx = CAM_ORDER.indexOf(cameraPreset);
    setCameraPreset(CAM_ORDER[(idx + 1) % CAM_ORDER.length]);
  };

  return (
    <div className="lg:hidden absolute bottom-[calc(0.5rem+env(safe-area-inset-bottom))] left-2 right-2 z-30 flex justify-center pointer-events-none">
      <div className="pointer-events-auto studio-panel rounded-2xl px-1.5 py-1 flex items-center gap-0.5 shadow-xl overflow-x-auto max-w-full">
        <button
          onClick={() => setMobileDrawer(mobileDrawer === 'palette' ? 'none' : 'palette')}
          className={`flex flex-col items-center justify-center px-2 py-1 rounded-xl text-[10px] font-medium whitespace-nowrap shrink-0 transition ${
            mobileDrawer === 'palette'
              ? 'bg-cyan-500/20 text-cyan-300'
              : 'text-slate-300 hover:bg-slate-800/60'
          }`}
        >
          <Package className="w-4 h-4 mb-0.5" />
          อุปกรณ์
        </button>

        <div className="w-px h-6 bg-slate-700/40 shrink-0" />

        <button
          onClick={() => setToolMode('select')}
          className={`flex flex-col items-center justify-center px-2 py-1 rounded-xl text-[10px] font-medium whitespace-nowrap shrink-0 transition ${
            toolMode === 'select'
              ? 'bg-cyan-500/20 text-cyan-300'
              : 'text-slate-300 hover:bg-slate-800/60'
          }`}
        >
          <MousePointer2 className="w-4 h-4 mb-0.5" />
          เลือก
        </button>

        <button
          onClick={() => setToolMode('wire')}
          className={`flex flex-col items-center justify-center px-2 py-1 rounded-xl text-[10px] font-medium whitespace-nowrap shrink-0 transition ${
            toolMode === 'wire'
              ? 'bg-amber-500/20 text-amber-300'
              : 'text-slate-300 hover:bg-slate-800/60'
          }`}
        >
          <Cable className="w-4 h-4 mb-0.5" />
          สายไฟ
        </button>

        <button
          onClick={rotateSelectedComponent}
          className="flex flex-col items-center justify-center px-2 py-1 rounded-xl text-[10px] font-medium whitespace-nowrap shrink-0 text-slate-300 hover:bg-slate-800/60 transition"
        >
          <RotateCw className="w-4 h-4 mb-0.5" />
          หมุน
        </button>

        {selectedId && (
          <button
            onClick={deleteSelected}
            className="flex flex-col items-center justify-center px-2 py-1 rounded-xl text-[10px] font-medium whitespace-nowrap shrink-0 text-rose-300 hover:bg-rose-500/15 transition"
          >
            <Trash2 className="w-4 h-4 mb-0.5" />
            ลบ
          </button>
        )}

        <button
          onClick={cycleCamera}
          className="flex flex-col items-center justify-center px-2 py-1 rounded-xl text-[10px] font-medium whitespace-nowrap shrink-0 text-slate-300 hover:bg-slate-800/60 transition"
        >
          <Camera className="w-4 h-4 mb-0.5" />
          กล้อง
        </button>

        <div className="w-px h-6 bg-slate-700/40 shrink-0" />

        <button
          onClick={() => setMobileDrawer(mobileDrawer === 'inspector' ? 'none' : 'inspector')}
          className={`relative flex flex-col items-center justify-center px-2 py-1 rounded-xl text-[10px] font-medium whitespace-nowrap shrink-0 transition ${
            mobileDrawer === 'inspector'
              ? 'bg-cyan-500/20 text-cyan-300'
              : 'text-slate-300 hover:bg-slate-800/60'
          }`}
        >
          <Gauge className="w-4 h-4 mb-0.5" />
          วัดไฟ
          {warningsCount > 0 && (
            <span className="absolute top-0.5 right-1 w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
          )}
        </button>
      </div>
    </div>
  );
}
