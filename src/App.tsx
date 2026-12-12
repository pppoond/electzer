import { useEffect } from 'react';
import { AuthModal } from './components/AuthModal';
import { ComponentPalette } from './components/ComponentPalette';
import { DemoCinemaOverlay } from './components/DemoCinemaOverlay';
import { InspectorPanel } from './components/InspectorPanel';
import { LessonPanel } from './components/LessonPanel';
import { MobileQuickBar } from './components/MobileQuickBar';
import { ProjectsModal } from './components/ProjectsModal';
import { SchematicNetlistModal } from './components/SchematicNetlistModal';
import { TopBar } from './components/TopBar';
import { COMPONENT_CATALOG } from './catalog/components';
import { WorkbenchScene } from './scene/WorkbenchScene';
import { useLabStore } from './store/useLabStore';

export function App() {
  const initApp = useLabStore((s) => s.initApp);
  const theme = useLabStore((s) => s.theme);
  const toolMode = useLabStore((s) => s.toolMode);
  const placingType = useLabStore((s) => s.placingType);
  const wireStartHole = useLabStore((s) => s.wireStartHole);
  const setToolMode = useLabStore((s) => s.setToolMode);
  const rotateSelectedComponent = useLabStore((s) => s.rotateSelectedComponent);
  const deleteSelected = useLabStore((s) => s.deleteSelected);

  useEffect(() => {
    initApp();
  }, [initApp]);

  useEffect(() => {
    document.body.dataset.theme = theme;
  }, [theme]);

  // Global workbench keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      if (e.key === 'Escape') {
        setToolMode('select');
      } else if (e.key.toLowerCase() === 'v') {
        setToolMode('select');
      } else if (e.key.toLowerCase() === 'w') {
        setToolMode('wire');
      } else if (e.key.toLowerCase() === 'r') {
        rotateSelectedComponent();
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        deleteSelected();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [setToolMode, rotateSelectedComponent, deleteSelected]);

  return (
    <div
      data-theme={theme}
      className="cute-root h-screen w-screen flex flex-col bg-[#090d16] text-slate-100 overflow-hidden"
    >
      <TopBar />

      <div className="flex-1 flex min-h-0 relative">
        <ComponentPalette />

        {/* Central 3D Bird's-Eye Workbench */}
        <main className="flex-1 relative min-w-0 h-full">
          <WorkbenchScene />

          {/* Guided Step-by-Step 3D Assembly Cinema Player */}
          <DemoCinemaOverlay />

          {/* Active Tool Mode Floating HUD Pill */}
          {toolMode !== 'select' && (
            <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20 px-4 py-2 rounded-full studio-panel border-cyan-400/50 text-xs flex items-center gap-3">
              {toolMode === 'place' && placingType && (
                <>
                  <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
                  <span>
                    กำลังวาง:{' '}
                    <strong className="text-cyan-300">
                      {COMPONENT_CATALOG[placingType].nameTh}
                    </strong>{' '}
                    — คลิกรูบน Breadboard เพื่อวาง (กด <kbd className="font-mono text-cyan-300">R</kbd> หมุน /{' '}
                    <kbd className="font-mono text-slate-300">Esc</kbd> ยกเลิก)
                  </span>
                </>
              )}
              {toolMode === 'wire' && (
                <>
                  <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                  <span>
                    {wireStartHole
                      ? `ลากสายไฟจากรู ${wireStartHole} → คลิกรูปลายทางเพื่อเชื่อมต่อ`
                      : 'โหมดลากสายไฟ: คลิกรูต้นทางบน Breadboard'}
                  </span>
                </>
              )}
            </div>
          )}

          {/* Lesson Guide Floating Panel */}
          <LessonPanel />

          {/* Mobile / Tablet Bottom Quick Dock */}
          <MobileQuickBar />
        </main>

        <InspectorPanel />
      </div>

      {/* Modals */}
      <SchematicNetlistModal />
      <AuthModal />
      <ProjectsModal />
    </div>
  );
}

export default App;
