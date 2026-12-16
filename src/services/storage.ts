import type { CircuitDocument } from '../types/circuit';

export interface AuthUser {
  id: string;
  email: string;
  displayName: string;
}

export interface ProgressSnapshot {
  completedLessonIds: string[];
  currentLessonId: string;
}

const KEYS = {
  PROGRESS: 'electzer_progress_v1',
  CIRCUITS: 'electzer_circuits_v1',
  AUTOSAVE: 'electzer_autosave_v1',
};

export function loadLocalProgress(): ProgressSnapshot {
  try {
    const raw = localStorage.getItem(KEYS.PROGRESS);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        completedLessonIds: Array.isArray(parsed.completedLessonIds) ? parsed.completedLessonIds : [],
        currentLessonId: typeof parsed.currentLessonId === 'string' ? parsed.currentLessonId : 'lesson-1-breadboard',
      };
    }
  } catch {
    // ignore corrupted storage
  }
  return { completedLessonIds: [], currentLessonId: 'lesson-1-breadboard' };
}

export function saveLocalProgress(progress: ProgressSnapshot) {
  try {
    localStorage.setItem(KEYS.PROGRESS, JSON.stringify(progress));
  } catch {
    // ignore quota errors
  }
}

export function loadLocalCircuits(): CircuitDocument[] {
  try {
    const raw = localStorage.getItem(KEYS.CIRCUITS);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore
  }
  return [];
}

export function saveLocalCircuits(circuits: CircuitDocument[]) {
  try {
    localStorage.setItem(KEYS.CIRCUITS, JSON.stringify(circuits));
  } catch {
    // ignore
  }
}

export function loadAutosaveCircuit(): CircuitDocument | null {
  try {
    const raw = localStorage.getItem(KEYS.AUTOSAVE);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  return null;
}

export function saveAutosaveCircuit(doc: CircuitDocument) {
  try {
    localStorage.setItem(KEYS.AUTOSAVE, JSON.stringify(doc));
  } catch {
    // ignore
  }
}

// --- Optional Backend SQLite Sync API ---

async function apiRequest<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...(options?.headers ?? {}) },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const errMsg =
      typeof data.error === 'string'
        ? data.error
        : data.error?.message || `HTTP ${res.status}`;
    throw new Error(errMsg);
  }
  return data as T;
}

export const cloudApi = {
  async me(): Promise<AuthUser | null> {
    try {
      const res = await apiRequest<{ user: AuthUser | null }>('/api/auth/me');
      return res.user;
    } catch {
      return null;
    }
  },
  async register(email: string, password: string, displayName: string): Promise<AuthUser> {
    const res = await apiRequest<{ user: AuthUser }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, displayName }),
    });
    return res.user;
  },
  async login(email: string, password: string): Promise<AuthUser> {
    const res = await apiRequest<{ user: AuthUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    return res.user;
  },
  async logout(): Promise<void> {
    await apiRequest('/api/auth/logout', { method: 'POST' });
  },
  async getProgress(): Promise<ProgressSnapshot> {
    return apiRequest<ProgressSnapshot>('/api/progress');
  },
  async saveProgress(progress: ProgressSnapshot): Promise<void> {
    await apiRequest('/api/progress', {
      method: 'PUT',
      body: JSON.stringify(progress),
    });
  },
  async listCircuits(): Promise<CircuitDocument[]> {
    const res = await apiRequest<{ circuits: CircuitDocument[] }>('/api/circuits');
    return res.circuits;
  },
  async saveCircuit(doc: CircuitDocument): Promise<CircuitDocument> {
    const res = await apiRequest<{ circuit: CircuitDocument }>('/api/circuits', {
      method: 'POST',
      body: JSON.stringify(doc),
    });
    return res.circuit;
  },
  async deleteCircuit(id: string): Promise<void> {
    await apiRequest(`/api/circuits/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },
};
