import { useRef, useState } from 'react';
import { Download, FolderOpen, Save, Trash2, Upload, X } from 'lucide-react';
import { useLabStore } from '../store/useLabStore';

export function ProjectsModal() {
  const isOpen = useLabStore((s) => s.isProjectsOpen);
  const setOpen = useLabStore((s) => s.setProjectsOpen);
  const savedCircuits = useLabStore((s) => s.savedCircuits);
  const saveCurrentCircuit = useLabStore((s) => s.saveCurrentCircuit);
  const loadCircuitDocument = useLabStore((s) => s.loadCircuitDocument);
  const deleteSavedCircuit = useLabStore((s) => s.deleteSavedCircuit);
  const exportCircuitJson = useLabStore((s) => s.exportCircuitJson);
  const importCircuitJson = useLabStore((s) => s.importCircuitJson);
  const clearBoard = useLabStore((s) => s.clearBoard);
  const user = useLabStore((s) => s.user);

  const [name, setName] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await saveCurrentCircuit(name);
    setName('');
    setStatusMsg(user ? 'บันทึกวงจรลง LocalStorage + ฐานข้อมูล SQLite เรียบร้อย!' : 'บันทึกวงจรลงเครื่อง (LocalStorage) เรียบร้อย!');
  };

  const handleExport = () => {
    const json = exportCircuitJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `electzer-circuit-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const ok = importCircuitJson(text);
    setStatusMsg(ok ? 'นำเข้าไฟล์วงจรสำเร็จ!' : 'ไฟล์ JSON ไม่ถูกต้อง');
    if (ok) setOpen(false);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-lg studio-panel rounded-2xl overflow-hidden flex flex-col max-h-[82vh]">
        <div className="px-5 py-3.5 bg-slate-900/95 border-b border-cyan-500/20 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-100">
            <FolderOpen className="w-4 h-4 text-cyan-400" />
            โปรเจกต์วงจรของฉัน ({user ? 'Cloud SQLite + Local' : 'LocalStorage'})
          </div>
          <button
            onClick={() => setOpen(false)}
            className="p-1 rounded hover:bg-slate-800 text-slate-400"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto">
          {/* Save Current Circuit */}
          <form onSubmit={handleSave} className="flex gap-2">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="ตั้งชื่อวงจรปัจจุบันเพื่อบันทึก..."
              className="flex-1 px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-100 focus:outline-none focus:border-cyan-400"
            />
            <button
              type="submit"
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-cyan-500 hover:bg-cyan-400 text-slate-950 transition"
            >
              <Save className="w-3.5 h-3.5" />
              บันทึก
            </button>
          </form>

          {/* Export / Import / Clear */}
          <div className="flex flex-wrap gap-2">
            <button
              onClick={handleExport}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200"
            >
              <Download className="w-3.5 h-3.5 text-cyan-400" />
              Export JSON
            </button>
            <button
              onClick={() => fileRef.current?.click()}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200"
            >
              <Upload className="w-3.5 h-3.5 text-emerald-400" />
              Import JSON
            </button>
            <input ref={fileRef} type="file" accept=".json" className="hidden" onChange={handleImportFile} />
            <button
              onClick={() => {
                clearBoard();
                setOpen(false);
              }}
              className="ml-auto flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs bg-rose-950/60 hover:bg-rose-900/60 border border-rose-500/30 text-rose-200"
            >
              <Trash2 className="w-3.5 h-3.5" />
              ล้างบอร์ดทั้งหมด
            </button>
          </div>

          {statusMsg && (
            <div className="text-xs text-emerald-300 bg-emerald-950/50 border border-emerald-500/30 rounded-lg p-2">
              {statusMsg}
            </div>
          )}

          {/* Saved Circuits List */}
          <div className="space-y-2">
            <div className="text-xs font-semibold text-slate-400">วงจรที่บันทึกไว้ ({savedCircuits.length})</div>
            {savedCircuits.length === 0 ? (
              <div className="text-center py-8 text-xs text-slate-500 border border-dashed border-slate-800 rounded-xl">
                ยังไม่มีโปรเจกต์ที่บันทึกไว้ ลองตั้งชื่อด้านบนแล้วกดบันทึกได้เลย!
              </div>
            ) : (
              savedCircuits.map((doc) => (
                <div
                  key={doc.id}
                  className="flex items-center justify-between gap-2 p-3 rounded-xl bg-slate-900/80 border border-slate-800 hover:border-cyan-500/35 transition"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-100 truncate">{doc.name}</div>
                    <div className="text-[11px] font-mono text-slate-400">
                      {doc.components.length} อุปกรณ์ • {doc.wires.length} สายไฟ
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => loadCircuitDocument(doc)}
                      className="px-2.5 py-1 rounded-lg text-xs bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-200 border border-cyan-400/40"
                    >
                      เปิดวงจร
                    </button>
                    <button
                      onClick={() => deleteSavedCircuit(doc.id)}
                      className="p-1.5 rounded-lg hover:bg-rose-950/70 text-slate-400 hover:text-rose-300"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
