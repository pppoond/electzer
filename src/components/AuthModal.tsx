import { useState } from 'react';
import { Cloud, Lock, Mail, User, X } from 'lucide-react';
import { useLabStore } from '../store/useLabStore';

export function AuthModal() {
  const isOpen = useLabStore((s) => s.isAuthOpen);
  const setOpen = useLabStore((s) => s.setAuthOpen);
  const login = useLabStore((s) => s.login);
  const register = useLabStore((s) => s.register);

  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (tab === 'login') {
        await login(email, password);
      } else {
        await register(email, password, displayName);
      }
      setEmail('');
      setPassword('');
      setDisplayName('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md studio-panel rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 bg-slate-900/95 border-b border-cyan-500/20 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-100">
            <Cloud className="w-4 h-4 text-cyan-400" />
            เข้าสู่ระบบเพื่อซิงก์ข้อมูลลงฐานข้อมูล (SQLite)
          </div>
          <button
            onClick={() => setOpen(false)}
            className="p-1 rounded hover:bg-slate-800 text-slate-400"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="text-xs text-slate-400 bg-slate-900/80 border border-slate-800 rounded-xl p-3 leading-relaxed">
            คุณสามารถใช้งานได้ทันทีโดยไม่ต้องล็อกอิน (เก็บลง LocalStorage) แต่หากสมัครสมาชิก/เข้าสู่ระบบ
            ความคืบหน้าบทเรียนและโปรเจกต์วงจรทั้งหมดจะถูกซิงก์เก็บลงฐานข้อมูล SQLite จริงอัตโนมัติ
          </div>

          {/* Tab Switch */}
          <div className="grid grid-cols-2 gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800">
            <button
              type="button"
              onClick={() => {
                setTab('login');
                setError(null);
              }}
              className={`py-1.5 rounded-md text-xs font-medium transition ${
                tab === 'login' ? 'bg-cyan-500/20 text-cyan-200' : 'text-slate-400'
              }`}
            >
              เข้าสู่ระบบ (Login)
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('register');
                setError(null);
              }}
              className={`py-1.5 rounded-md text-xs font-medium transition ${
                tab === 'register' ? 'bg-cyan-500/20 text-cyan-200' : 'text-slate-400'
              }`}
            >
              สมัครสมาชิก (Register)
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            {tab === 'register' && (
              <div className="space-y-1">
                <label className="text-xs text-slate-300">ชื่อที่แสดง (Display Name)</label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="เช่น Maker Somchai"
                    className="w-full pl-9 pr-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-100 focus:outline-none focus:border-cyan-400"
                  />
                </div>
              </div>
            )}

            <div className="space-y-1">
              <label className="text-xs text-slate-300">อีเมล (Email)</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full pl-9 pr-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-100 focus:outline-none focus:border-cyan-400"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs text-slate-300">รหัสผ่าน (อย่างน้อย 6 ตัวอักษร)</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••"
                  className="w-full pl-9 pr-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-100 focus:outline-none focus:border-cyan-400"
                />
              </div>
            </div>

            {error && (
              <div className="text-xs text-rose-300 bg-rose-950/60 border border-rose-500/40 rounded-lg p-2.5">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-xl text-xs font-semibold bg-cyan-500 hover:bg-cyan-400 text-slate-950 disabled:opacity-50 transition"
            >
              {loading
                ? 'กำลังดำเนินการ...'
                : tab === 'login'
                  ? 'เข้าสู่ระบบและซิงก์ข้อมูล'
                  : 'สร้างบัญชีและซิงก์ข้อมูล'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
