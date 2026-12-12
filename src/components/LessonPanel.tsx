import { useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Circle,
  Lightbulb,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { LESSONS } from '../curriculum/lessons';
import { useLabStore } from '../store/useLabStore';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from './ui/Select';

export function LessonPanel() {
  const mode = useLabStore((s) => s.mode);
  const currentLessonId = useLabStore((s) => s.currentLessonId);
  const completedLessonIds = useLabStore((s) => s.completedLessonIds);
  const selectLesson = useLabStore((s) => s.selectLesson);
  const resetCurrentLesson = useLabStore((s) => s.resetCurrentLesson);
  const components = useLabStore((s) => s.components);
  const wires = useLabStore((s) => s.wires);
  const simulation = useLabStore((s) => s.simulation);
  const hasOpenedSchematic = useLabStore((s) => s.hasOpenedSchematic);

  const [collapsed, setCollapsed] = useState(
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );
  const [showHint, setShowHint] = useState(false);

  if (mode !== 'lesson') return null;

  const lesson = LESSONS.find((l) => l.id === currentLessonId) ?? LESSONS[0];
  const lessonIdx = LESSONS.findIndex((l) => l.id === lesson.id);
  const nextLesson = LESSONS[lessonIdx + 1];

  const objectiveResults = lesson.objectives.map((obj) => ({
    ...obj,
    passed: obj.check(components, wires, simulation, { openedSchematic: hasOpenedSchematic }),
  }));
  const allPassed = objectiveResults.every((o) => o.passed);

  return (
    <div className="absolute bottom-20 lg:bottom-4 left-2 right-2 sm:right-auto sm:left-4 sm:w-[360px] lg:w-[380px] studio-panel rounded-2xl overflow-hidden z-20">
      {/* Header Bar */}
      <div className="px-4 py-2.5 bg-slate-900/90 border-b border-cyan-500/20 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="px-2 py-0.5 rounded-md text-[11px] font-mono font-bold bg-cyan-500/20 text-cyan-300 shrink-0">
            บทที่ {lesson.number}/{LESSONS.length}
          </span>
          <span className="text-xs font-semibold text-slate-100 truncate">{lesson.titleTh}</span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="text-[10px] font-mono text-emerald-300">
            ผ่านแล้ว {completedLessonIds.length}/{LESSONS.length}
          </span>
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-slate-200"
          >
            {collapsed ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {!collapsed && (
        <div className="p-4 space-y-3 max-h-[52vh] overflow-y-auto">
          {/* Lesson Selector (Radix UI Select) */}
          <div className="flex items-center gap-2">
            <div className="flex-1 min-w-0">
              <Select
                value={lesson.id}
                onValueChange={(val) => {
                  setShowHint(false);
                  selectLesson(val);
                }}
              >
                <SelectTrigger aria-label="เลือกบทเรียน">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent side="top" align="start">
                  {LESSONS.map((l) => {
                    const isDone = completedLessonIds.includes(l.id);
                    return (
                      <SelectItem key={l.id} value={l.id}>
                        <span className="flex items-center gap-1.5">
                          <span className="font-mono text-[10px] text-cyan-400">
                            {String(l.number).padStart(2, '0')}
                          </span>
                          <span>{l.titleTh}</span>
                          {isDone && (
                            <span className="ml-1 text-[10px] text-emerald-400 font-mono">✓</span>
                          )}
                        </span>
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>
            <button
              onClick={() => {
                setShowHint(false);
                resetCurrentLesson();
              }}
              className="h-9 px-2.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-300 hover:text-cyan-300 hover:border-cyan-500/40 transition"
              title="รีเซ็ตวงจรตั้งต้นของบทเรียนนี้"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="text-[11px] font-mono text-cyan-400/90">
            {lesson.titleEn} • {lesson.difficulty}
          </div>

          <p className="text-xs text-slate-300 leading-relaxed">{lesson.summaryTh}</p>

          {/* Key Theory Points */}
          <ul className="space-y-1 bg-slate-950/70 rounded-xl p-2.5 border border-slate-800/90 text-[11px] text-slate-300 list-disc pl-6">
            {lesson.theoryPointsTh.map((pt, i) => (
              <li key={i} className="leading-relaxed">
                {pt}
              </li>
            ))}
          </ul>

          {/* Real-Time Auto-Verified Objectives */}
          <div className="space-y-1.5">
            <div className="text-[11px] font-semibold text-slate-400">
              ภารกิจที่ต้องทำให้สำเร็จ (ตรวจจากวงจรจริง):
            </div>
            {objectiveResults.map((obj) => (
              <div
                key={obj.id}
                className={`flex items-start gap-2 p-2 rounded-lg border text-xs transition ${
                  obj.passed
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
                    : 'bg-slate-900/70 border-slate-800 text-slate-300'
                }`}
              >
                {obj.passed ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                ) : (
                  <Circle className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                )}
                <span>{obj.textTh}</span>
              </div>
            ))}
          </div>

          {/* Hint & Next Lesson Footer */}
          <div className="flex items-center justify-between gap-2 pt-1">
            <button
              onClick={() => setShowHint(!showHint)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 transition"
            >
              <Lightbulb className="w-3.5 h-3.5" />
              {showHint ? 'ซ่อนคำใบ้' : 'ดูคำใบ้'}
            </button>

            {allPassed && nextLesson && (
              <button
                onClick={() => {
                  setShowHint(false);
                  selectLesson(nextLesson.id);
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-lg shadow-emerald-500/25 transition"
              >
                <Sparkles className="w-3.5 h-3.5" />
                ผ่านแล้ว! ไปบทที่ {nextLesson.number}
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {showHint && (
            <div className="text-[11px] bg-amber-950/50 border border-amber-500/40 text-amber-200 rounded-lg p-2.5 leading-relaxed">
              💡 {lesson.hintTh}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
