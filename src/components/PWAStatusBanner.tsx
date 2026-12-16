import { CheckCircle2, RefreshCw, Share, WifiOff, X } from 'lucide-react';
import { usePWA } from '../context/PWAContext';

export function PWAStatusBanner() {
  const {
    isOnline,
    needRefresh,
    offlineReady,
    showIOSGuide,
    setShowIOSGuide,
    updateApp,
    dismissUpdate,
    dismissOfflineReady,
  } = usePWA();

  return (
    <>
      {/* Bottom-right floating PWA status toasts */}
      <div className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] sm:bottom-4 right-3 sm:right-4 z-50 flex flex-col items-end gap-2 pointer-events-none max-w-[calc(100vw-1.5rem)]">
        {!isOnline && (
          <div className="pointer-events-auto studio-panel px-3.5 py-2 rounded-xl border-amber-400/50 flex items-center gap-2 text-xs shadow-lg">
            <WifiOff className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="text-slate-200">
              โหมดออฟไลน์ — จำลองวงจรและบันทึกในเครื่องได้ปกติ
            </span>
          </div>
        )}

        {offlineReady && (
          <div className="pointer-events-auto studio-panel px-3.5 py-2.5 rounded-xl border-emerald-400/50 flex items-center gap-2.5 text-xs shadow-lg">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="text-slate-200">พร้อมใช้งานแบบออฟไลน์แล้ว</span>
            <button
              onClick={dismissOfflineReady}
              className="p-0.5 rounded hover:bg-slate-800/70 text-slate-400 hover:text-slate-200 transition"
              aria-label="ปิดการแจ้งเตือน"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {needRefresh && (
          <div className="pointer-events-auto studio-panel px-3.5 py-2.5 rounded-xl border-cyan-400/60 flex items-center gap-3 text-xs shadow-xl">
            <RefreshCw className="w-4 h-4 text-cyan-400 shrink-0 animate-spin" />
            <div className="flex flex-col">
              <span className="font-semibold text-slate-100">มีเวอร์ชันใหม่พร้อมใช้งาน</span>
              <span className="text-[11px] text-slate-400">รีโหลดเพื่ออัปเดต Electzer ล่าสุด</span>
            </div>
            <button
              onClick={() => updateApp()}
              className="px-2.5 py-1 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold whitespace-nowrap transition"
            >
              อัปเดตเลย
            </button>
            <button
              onClick={dismissUpdate}
              className="p-1 rounded hover:bg-slate-800/70 text-slate-400 hover:text-slate-200 transition"
              aria-label="ไว้ภายหลัง"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* iOS Safari Add-to-Home-Screen Guide Modal */}
      {showIOSGuide && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowIOSGuide(false)}
        >
          <div
            className="studio-panel w-full max-w-sm rounded-2xl p-5 space-y-3.5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-sm text-slate-100">
                ติดตั้ง Electzer บน iPhone / iPad
              </h3>
              <button
                onClick={() => setShowIOSGuide(false)}
                className="p-1 rounded-lg hover:bg-slate-800/60 text-slate-400"
                aria-label="ปิด"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <ol className="text-xs text-slate-300 space-y-2 list-decimal list-inside leading-relaxed">
              <li>
                แตะปุ่ม <strong className="text-cyan-300 inline-flex items-center gap-1"><Share className="w-3.5 h-3.5 inline" /> แชร์ (Share)</strong> ที่แถบด้านล่างของ Safari
              </li>
              <li>
                เลื่อนลงแล้วเลือก <strong className="text-cyan-300">เพิ่มไปยังหน้าจอโฮม (Add to Home Screen)</strong>
              </li>
              <li>
                แตะ <strong className="text-cyan-300">เพิ่ม (Add)</strong> เพื่อเปิดใช้งานแบบเต็มจอและออฟไลน์
              </li>
            </ol>
            <button
              onClick={() => setShowIOSGuide(false)}
              className="w-full py-2 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-cyan-200 text-xs font-medium transition"
            >
              เข้าใจแล้ว
            </button>
          </div>
        </div>
      )}
    </>
  );
}
