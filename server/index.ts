import crypto from 'node:crypto';
import cookieParser from 'cookie-parser';
import express, { type NextFunction, type Request, type Response } from 'express';
import { db, DB_PATH } from './db.ts';

const app = express();
const PORT = Number(process.env.PORT || 3001);
const SESSION_COOKIE = 'electzer_session';

app.use(express.json({ limit: '2mb' }));
app.use(cookieParser());

interface AuthedRequest extends Request {
  user?: { id: string; email: string; displayName: string };
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, stored: string): boolean {
  const [salt, expectedHex] = stored.split(':');
  if (!salt || !expectedHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function createSession(userId: string, res: Response) {
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 30).toISOString();
  db.prepare('INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)').run(
    token,
    userId,
    expiresAt
  );
  res.cookie(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    maxAge: 1000 * 60 * 60 * 24 * 30,
  });
}

function attachUser(req: AuthedRequest, _res: Response, next: NextFunction) {
  const token = req.cookies?.[SESSION_COOKIE];
  if (typeof token === 'string' && token.length > 0) {
    const row = db
      .prepare(
        `SELECT u.id, u.email, u.display_name, s.expires_at
         FROM sessions s
         JOIN users u ON u.id = s.user_id
         WHERE s.token = ?`
      )
      .get(token) as
      | { id: string; email: string; display_name: string; expires_at: string }
      | undefined;

    if (row && new Date(row.expires_at).getTime() > Date.now()) {
      req.user = { id: row.id, email: row.email, displayName: row.display_name };
    }
  }
  next();
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  if (!req.user) {
    res.status(401).json({ error: 'กรุณาเข้าสู่ระบบก่อนดำเนินการ' });
    return;
  }
  next();
}

app.use(attachUser);

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, dbPath: DB_PATH });
});

app.get('/api/auth/me', (req: AuthedRequest, res) => {
  res.json({ user: req.user ?? null });
});

app.post('/api/auth/register', (req, res) => {
  const email = String(req.body?.email ?? '').trim().toLowerCase();
  const password = String(req.body?.password ?? '');
  const displayName = String(req.body?.displayName ?? '').trim() || email.split('@')[0];

  if (!email || !email.includes('@')) {
    res.status(400).json({ error: 'กรุณากรอกอีเมลให้ถูกต้อง' });
    return;
  }
  if (password.length < 6) {
    res.status(400).json({ error: 'รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร' });
    return;
  }

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) {
    res.status(409).json({ error: 'อีเมลนี้ถูกใช้งานแล้ว กรุณาเข้าสู่ระบบ' });
    return;
  }

  const id = `usr_${crypto.randomUUID()}`;
  const now = new Date().toISOString();
  db.prepare(
    'INSERT INTO users (id, email, display_name, password_hash, created_at) VALUES (?, ?, ?, ?, ?)'
  ).run(id, email, displayName, hashPassword(password), now);

  db.prepare(
    'INSERT INTO user_progress (user_id, completed_lessons_json, current_lesson_id, updated_at) VALUES (?, ?, ?, ?)'
  ).run(id, '[]', 'lesson-1-breadboard', now);

  createSession(id, res);
  res.status(201).json({ user: { id, email, displayName } });
});

app.post('/api/auth/login', (req, res) => {
  const email = String(req.body?.email ?? '').trim().toLowerCase();
  const password = String(req.body?.password ?? '');

  const row = db
    .prepare('SELECT id, email, display_name, password_hash FROM users WHERE email = ?')
    .get(email) as
    | { id: string; email: string; display_name: string; password_hash: string }
    | undefined;

  if (!row || !verifyPassword(password, row.password_hash)) {
    res.status(401).json({ error: 'อีเมลหรือรหัสผ่านไม่ถูกต้อง' });
    return;
  }

  createSession(row.id, res);
  res.json({ user: { id: row.id, email: row.email, displayName: row.display_name } });
});

app.post('/api/auth/logout', (req, res) => {
  const token = req.cookies?.[SESSION_COOKIE];
  if (typeof token === 'string') {
    db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
  }
  res.clearCookie(SESSION_COOKIE);
  res.json({ ok: true });
});

app.get('/api/progress', requireAuth, (req: AuthedRequest, res) => {
  const row = db
    .prepare('SELECT completed_lessons_json, current_lesson_id FROM user_progress WHERE user_id = ?')
    .get(req.user!.id) as
    | { completed_lessons_json: string; current_lesson_id: string }
    | undefined;

  res.json({
    completedLessonIds: row ? JSON.parse(row.completed_lessons_json) : [],
    currentLessonId: row?.current_lesson_id ?? 'lesson-1-breadboard',
  });
});

app.put('/api/progress', requireAuth, (req: AuthedRequest, res) => {
  const completed = Array.isArray(req.body?.completedLessonIds) ? req.body.completedLessonIds : [];
  const currentLessonId = String(req.body?.currentLessonId ?? 'lesson-1-breadboard');
  const now = new Date().toISOString();

  db.prepare(
    `INSERT INTO user_progress (user_id, completed_lessons_json, current_lesson_id, updated_at)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET
       completed_lessons_json = excluded.completed_lessons_json,
       current_lesson_id = excluded.current_lesson_id,
       updated_at = excluded.updated_at`
  ).run(req.user!.id, JSON.stringify(completed), currentLessonId, now);

  res.json({ ok: true });
});

app.get('/api/circuits', requireAuth, (req: AuthedRequest, res) => {
  const rows = db
    .prepare('SELECT circuit_json FROM saved_circuits WHERE user_id = ? ORDER BY updated_at DESC')
    .all(req.user!.id) as Array<{ circuit_json: string }>;

  res.json({
    circuits: rows.map((r) => JSON.parse(r.circuit_json)),
  });
});

app.post('/api/circuits', requireAuth, (req: AuthedRequest, res) => {
  const doc = req.body;
  if (!doc || typeof doc.id !== 'string' || typeof doc.name !== 'string') {
    res.status(400).json({ error: 'ข้อมูลวงจรไม่ถูกต้อง' });
    return;
  }
  const now = new Date().toISOString();
  const payload = { ...doc, updatedAt: now };

  db.prepare(
    `INSERT INTO saved_circuits (id, user_id, name, description, circuit_json, updated_at)
     VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       name = excluded.name,
       description = excluded.description,
       circuit_json = excluded.circuit_json,
       updated_at = excluded.updated_at`
  ).run(
    payload.id,
    req.user!.id,
    payload.name,
    payload.description ?? null,
    JSON.stringify(payload),
    now
  );

  res.status(201).json({ circuit: payload });
});

app.delete('/api/circuits/:id', requireAuth, (req: AuthedRequest, res) => {
  db.prepare('DELETE FROM saved_circuits WHERE id = ? AND user_id = ?').run(
    req.params.id,
    req.user!.id
  );
  res.json({ ok: true });
});

app.listen(PORT, () => {
  console.log(`[Electzer API] Listening on http://localhost:${PORT} (SQLite: ${DB_PATH})`);
});
