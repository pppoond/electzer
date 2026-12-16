import {
  Activity,
  BookOpen,
  Camera,
  Clapperboard,
  Cloud,
  CloudOff,
  Cpu,
  Download,
  FolderOpen,
  Layers,
  LogOut,
  Moon,
  Sun,
  User,
  Volume2,
  VolumeX,
  Wrench,
} from 'lucide-react';
import { useLabStore } from '../store/useLabStore';
import { usePWA } from '../context/PWAContext';
import { MascotVoltie } from './MascotVoltie';

export function TopBar() {
  const mode = useLabStore((s) => s.mode);
  const setMode = useLabStore((s) => s.setMode);
  const cameraPreset = useLabStore((s) => s.cameraPreset);
  const setCameraPreset = useLabStore((s) => s.setCameraPreset);
  const showCurrentFlow = useLabStore((s) => s.showCurrentFlow);
  const toggleCurrentFlow = useLabStore((s) => s.toggleCurrentFlow);
  const flowDirection = useLabStore((s) => s.flowDirection);
  const toggleFlowDirection = useLabStore((s) => s.toggleFlowDirection);
  const isMuted = useLabStore((s) => s.isMuted);
  const toggleMute = useLabStore((s) => s.toggleMute);
  const theme = useLabStore((s) => s.theme);
  const toggleTheme = useLabStore((s) => s.toggleTheme);
  const setSchematicOpen = useLabStore((s) => s.setSchematicOpen);
  const setProjectsOpen = useLabStore((s) => s.setProjectsOpen);
  const setAuthOpen = useLabStore((s) => s.setAuthOpen);
  const user = useLabStore((s) => s.user);
  const syncStatus = useLabStore((s) => s.syncStatus);
  const logout = useLabStore((s) => s.logout);
  const isDemoActive = useLabStore((s) => s.isDemoActive);
  const startLessonDemo = useLabStore((s) => s.startLessonDemo);
  const { canInstall, promptInstall } = usePWA();

  return (
    <header className="h-13 sm:h-14 px-2 sm:px-4 flex items-center justify-between gap-1.5 sm:gap-2 bg-[#0c1220]/95 border-b border-cyan-500/20 backdrop-blur-md z-30 shrink-0">
      {/* Left: Brand & Mode Switcher */}
      <div className="flex items-center gap-1.5 sm:gap-3 min-w-0">
        <div className="flex items-center gap-2 shrink-0">
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-br from-sky-100 to-amber-50 dark:from-slate-800 dark:to-slate-900 border border-cyan-500/30 flex items-center justify-center shadow-sm">
            <MascotVoltie mood="happy" className="w-7 h-7 sm:w-8 sm:h-8" />
          </div>
          <div className="leading-tight hidden sm:block">
            <div className="font-bold text-sm tracking-wide text-slate-100 flex items-center gap-1.5">
              ELECTZER
              <span className="hidden md:inline text-[10px] font-mono px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                3D LAB
              </span>
            </div>
            <div className="hidden 2xl:block text-[11px] text-slate-400 whitespace-nowrap">
              เรียนรู้วงจรไฟฟ้า &amp; อิเล็กทรอนิกส์สู่ PCB
            </div>
          </div>
        </div>

        <div className="hidden sm:block h-6 w-px bg-slate-700/70" />

        {/* Mode Toggle */}
        <div className="flex items-center bg-slate-900/90 p-0.5 sm:p-1 rounded-lg border border-slate-700/70 shrink-0">
          <button
            onClick={() => setMode('lesson')}
            className={`flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-md text-[11px] sm:text-xs font-medium whitespace-nowrap transition ${
              mode === 'lesson'
                ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/40'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5 hidden sm:block shrink-0" />
            <span>บทเรียน</span>
          </button>
          <button
            onClick={() => setMode('sandbox')}
            className={`flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-md text-[11px] sm:text-xs font-medium whitespace-nowrap transition ${
              mode === 'sandbox'
                ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/40'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Wrench className="w-3.5 h-3.5 hidden sm:block shrink-0" />
            <span className="hidden sm:inline">Sandbox</span>
            <span className="sm:hidden">อิสระ</span>
          </button>
        </div>

        <button
          onClick={() => {
            setMode('lesson');
            startLessonDemo(true);
          }}
          className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border whitespace-nowrap transition shrink-0 ${
            isDemoActive
              ? 'bg-amber-500/25 border-amber-400 text-amber-300'
              : 'bg-gradient-to-r from-cyan-500/20 to-indigo-500/20 hover:from-cyan-500/30 hover:to-indigo-500/30 border-cyan-400/50 text-cyan-200'
          }`}
          title="ดู Animation สาธิตการประกอบวงจรทีละชิ้น"
        >
          <Clapperboard className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden 2xl:inline">ดู Animation ต่อวงจร</span>
          <span className="2xl:hidden">สาธิต</span>
        </button>
      </div>

      {/* Center: Camera & Current Flow Controls */}
      <div className="hidden xl:flex items-center gap-1.5 shrink-0">
        <div className="flex items-center gap-0.5 bg-slate-900/80 px-1.5 py-1 rounded-lg border border-slate-800 shrink-0">
          <Camera className="w-3.5 h-3.5 text-slate-400 mr-1 shrink-0" />
          {(
            [
              { id: 'birdseye', label: "Bird's-Eye" },
              { id: 'top', label: 'Top' },
              { id: 'isometric', label: 'Iso' },
            ] as const
          ).map((cam) => (
            <button
              key={cam.id}
              onClick={() => setCameraPreset(cam.id)}
              className={`px-2 py-0.5 rounded text-[11px] font-mono whitespace-nowrap transition ${
                cameraPreset === cam.id
                  ? 'bg-cyan-500/20 text-cyan-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {cam.label}
            </button>
          ))}
        </div>

        <button
          onClick={toggleCurrentFlow}
          className={`flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs border whitespace-nowrap shrink-0 transition ${
            showCurrentFlow
              ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-200'
              : 'bg-slate-900 border-slate-800 text-slate-400'
          }`}
          title="เปิด/ปิดแอนิเมชันกระแสไฟฟ้า"
        >
          <Activity className="w-3.5 h-3.5 shrink-0" />
          <span>กระแส</span>
        </button>

        {showCurrentFlow && (
          <button
            onClick={toggleFlowDirection}
            className="px-2 py-1.5 rounded-lg text-[11px] font-mono whitespace-nowrap shrink-0 bg-slate-900 border border-slate-800 text-slate-300 hover:border-cyan-500/40 transition"
            title="สลับทิศกระแสสมมติ (+ → -) กับอิเล็กตรอน (- → +)"
          >
            {flowDirection === 'conventional' ? '+→−' : 'e⁻'}
          </button>
        )}

        <button
          onClick={toggleTheme}
          className="w-8 h-8 flex items-center justify-center rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:border-cyan-500/40 shrink-0 transition"
          title={theme === 'cute' ? 'สลับเป็น Dark Studio' : 'สลับเป็น Cute Minimal'}
        >
          {theme === 'cute' ? (
            <Sun className="w-4 h-4 text-amber-500" />
          ) : (
            <Moon className="w-4 h-4 text-indigo-300" />
          )}
        </button>

        <button
          onClick={toggleMute}
          className="w-8 h-8 flex items-center justify-center rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-cyan-300 shrink-0 transition"
          title={isMuted ? 'เปิดเสียง Buzzer' : 'ปิดเสียง Buzzer'}
        >
          {isMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4" />}
        </button>
      </div>

      {/* Right: Mobile Demo, Theme, PCB Bridge, Projects & Auth/Sync */}
      <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
        <button
          onClick={() => {
            setMode('lesson');
            startLessonDemo(true);
          }}
          className={`sm:hidden w-8 h-8 flex items-center justify-center rounded-lg border transition ${
            isDemoActive
              ? 'bg-amber-500/25 border-amber-400 text-amber-300'
              : 'bg-cyan-500/15 border-cyan-400/40 text-cyan-300'
          }`}
          title="ดู Animation ต่อวงจร"
        >
          <Clapperboard className="w-4 h-4" />
        </button>

        <button
          onClick={toggleTheme}
          className="xl:hidden w-8 h-8 flex items-center justify-center rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:border-cyan-500/40 transition"
          title="สลับธีม Cute Minimal / Dark Studio"
        >
          {theme === 'cute' ? (
            <Sun className="w-4 h-4 text-amber-500" />
          ) : (
            <Moon className="w-4 h-4 text-indigo-300" />
          )}
        </button>

        {canInstall && (
          <button
            onClick={() => promptInstall()}
            className="w-8 h-8 sm:w-auto sm:h-auto flex items-center justify-center gap-1.5 sm:px-2.5 sm:py-1.5 rounded-lg text-xs font-medium bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-200 border border-emerald-400/40 whitespace-nowrap transition"
            title="ติดตั้ง Electzer เป็นแอป (PWA)"
          >
            <Download className="w-4 h-4 sm:w-3.5 sm:h-3.5 shrink-0" />
            <span className="hidden lg:inline">ติดตั้งแอป</span>
          </button>
        )}

        <button
          onClick={() => setSchematicOpen(true)}
          className="w-8 h-8 sm:w-auto sm:h-auto flex items-center justify-center gap-1.5 sm:px-2.5 sm:py-1.5 rounded-lg text-xs font-medium bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-200 border border-indigo-400/40 whitespace-nowrap transition"
          title="Schematic & PCB Netlist"
        >
          <Layers className="w-4 h-4 sm:w-3.5 sm:h-3.5 shrink-0" />
          <span className="hidden 2xl:inline">Schematic &amp; PCB Netlist</span>
          <span className="hidden md:inline 2xl:hidden">PCB Netlist</span>
        </button>

        <button
          onClick={() => setProjectsOpen(true)}
          className="w-8 h-8 sm:w-auto sm:h-auto flex items-center justify-center gap-1.5 sm:px-2.5 sm:py-1.5 rounded-lg text-xs bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700/80 whitespace-nowrap transition"
          title="โปรเจกต์ของฉัน"
        >
          <FolderOpen className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-cyan-400 shrink-0" />
          <span className="hidden sm:inline">โปรเจกต์</span>
        </button>

        {user ? (
          <div className="flex items-center gap-1 sm:gap-1.5 pl-2 pr-1 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/30">
            <Cloud className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span className="hidden sm:inline text-xs text-emerald-200 font-medium max-w-[90px] truncate">
              {user.displayName}
            </span>
            <button
              onClick={() => logout()}
              className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-rose-300 transition"
              title="ออกจากระบบ"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <button
            onClick={() => setAuthOpen(true)}
            className="w-8 h-8 sm:w-auto sm:h-auto flex items-center justify-center gap-1.5 sm:px-3 sm:py-1.5 rounded-lg text-xs font-medium bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-200 border border-cyan-500/35 whitespace-nowrap transition"
            title="เข้าสู่ระบบเพื่อซิงก์ข้อมูล"
          >
            <CloudOff className="w-3.5 h-3.5 text-slate-400 hidden sm:block" />
            <User className="w-4 h-4 sm:w-3.5 sm:h-3.5 shrink-0" />
            <span className="hidden sm:inline">เข้าสู่ระบบ</span>
          </button>
        )}
      </div>
    </header>
  );
}
