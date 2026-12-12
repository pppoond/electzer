import { useEffect } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  RotateCcw,
  Wrench,
  X,
} from 'lucide-react';
import { LESSONS } from '../curriculum/lessons';
import { useLabStore } from '../store/useLabStore';
import { MascotVoltie } from './MascotVoltie';

const SPEED_OPTIONS = [
  { ms: 3500, label: 'ช้า' },
  { ms: 2400, label: 'ปกติ' },
  { ms: 1300, label: 'เร็ว' },
];

export function DemoCinemaOverlay() {
  const isDemoActive = useLabStore((s) => s.isDemoActive);
  const isDemoPlaying = useLabStore((s) => s.isDemoPlaying);
  const demoStepIndex = useLabStore((s) => s.demoStepIndex);
  const demoNarration = useLabStore((s) => s.demoNarration);
  const demoSpeedMs = useLabStore((s) => s.demoSpeedMs);
  const currentLessonId = useLabStore((s) => s.currentLessonId);

  const stepDemoNext = useLabStore((s) => s.stepDemoNext);
  const stepDemoPrev = useLabStore((s) => s.stepDemoPrev);
  const jumpToDemoStep = useLabStore((s) => s.jumpToDemoStep);
  const setDemoSpeed = useLabStore((s) => s.setDemoSpeed);
  const toggleDemoPlay = useLabStore((s) => s.toggleDemoPlay);
  const startLessonDemo = useLabStore((s) => s.startLessonDemo);
  const stopLessonDemo = useLabStore((s) => s.stopLessonDemo);

  // Auto-play interval respecting user speed
  useEffect(() => {
    if (!isDemoActive || !isDemoPlaying) return;
    const timer = window.setInterval(() => {
      stepDemoNext();
    }, demoSpeedMs);
    return () => window.clearInterval(timer);
  }, [isDemoActive, isDemoPlaying, demoSpeedMs, stepDemoNext]);

  if (!isDemoActive) return null;

  const lesson = LESSONS.find((l) => l.id === currentLessonId) ?? LESSONS[0];
  const steps = lesson.demoSteps ?? [];
  const total = steps.length;
  const currentNum = Math.max(0, demoStepIndex + 1);
  const isFinished = demoStepIndex >= total - 1;

  return (
    <div className="absolute top-3 left-1/2 -translate-x-1/2 z-25 w-[560px] max-w-[calc(100%-1.5rem)] studio-panel rounded-2xl p-3 sm:p-3.5 border-cyan-400/45 shadow-2xl space-y-2.5">
      {/* Top Row: Voltie + Live Narration */}
      <div className="flex items-start gap-3">
        <MascotVoltie mood={isFinished ? 'celebrate' : 'thinking'} className="w-12 h-12 mt-0.5" />
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-cyan-500/20 text-cyan-300 shrink-0">
                🎬 บทที่ {lesson.number} • ขั้นที่ {currentNum}/{total}
              </span>
              <span className="text-[11px] text-slate-400 truncate hidden sm:inline">
                {lesson.titleTh}
              </span>
            </div>
            <button
              onClick={() => stopLessonDemo(true)}
              className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-slate-200 shrink-0"
              title="ปิดโหมดตัวอย่าง"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-xs sm:text-[13px] font-medium text-slate-100 leading-relaxed mt-1">
            {demoNarration ?? 'กำลังเตรียมบอร์ด...'}
          </p>
        </div>
      </div>

      {/* Clickable Step Timeline */}
      <div className="flex items-center gap-1.5 overflow-x-auto py-0.5">
        {steps.map((_, idx) => {
          const isCurrent = idx === demoStepIndex;
          const isDone = idx < demoStepIndex;
          return (
            <button
              key={idx}
              onClick={() => jumpToDemoStep(idx)}
              title={`ดูขั้นที่ ${idx + 1}`}
              className={`h-6 min-w-6 px-1.5 rounded-full font-mono text-[10px] font-bold transition flex items-center justify-center shrink-0 ${
                isCurrent
                  ? 'bg-cyan-500 text-slate-950 scale-110 shadow-md shadow-cyan-500/30'
                  : isDone
                    ? 'bg-cyan-500/25 text-cyan-300 hover:bg-cyan-500/40'
                    : 'bg-slate-800/80 text-slate-400 hover:bg-slate-700'
              }`}
            >
              {idx + 1}
            </button>
          );
        })}
      </div>

      {/* Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
        <div className="flex items-center gap-1.5">
          <button
            onClick={stepDemoPrev}
            disabled={demoStepIndex <= 0}
            className="p-1.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-200 hover:border-cyan-400/50 disabled:opacity-35 transition"
            title="ย้อนกลับ 1 ขั้น"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <button
            onClick={toggleDemoPlay}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-cyan-500 hover:bg-cyan-400 text-slate-950 transition shadow-sm"
          >
            {isDemoPlaying ? (
              <>
                <Pause className="w-3.5 h-3.5" />
                หยุด
              </>
            ) : isFinished ? (
              <>
                <RotateCcw className="w-3.5 h-3.5" />
                ดูซ้ำตั้งแต่ต้น
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" />
                เล่นต่อ
              </>
            )}
          </button>

          <button
            onClick={stepDemoNext}
            disabled={isFinished}
            className="p-1.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-200 hover:border-cyan-400/50 disabled:opacity-35 transition"
            title="ขั้นถัดไป"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          <button
            onClick={() => startLessonDemo(true)}
            className="p-1.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-400 hover:text-cyan-300 transition"
            title="เริ่มใหม่ตั้งแต่ชิ้นแรก"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Speed Selector + Try Yourself CTA */}
        <div className="flex items-center gap-2">
          <div className="flex items-center bg-slate-950/90 p-0.5 rounded-lg border border-slate-800">
            {SPEED_OPTIONS.map((opt) => (
              <button
                key={opt.ms}
                onClick={() => setDemoSpeed(opt.ms)}
                className={`px-2 py-1 rounded-md text-[10px] font-medium transition ${
                  demoSpeedMs === opt.ms
                    ? 'bg-cyan-500/20 text-cyan-300'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            onClick={() => stopLessonDemo(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 transition"
          >
            <Wrench className="w-3.5 h-3.5" />
            ลองต่อเอง!
          </button>
        </div>
      </div>
    </div>
  );
}
