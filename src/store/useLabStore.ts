import { create } from 'zustand';
import { COMPONENT_CATALOG } from '../catalog/components';
import { LESSONS } from '../curriculum/lessons';
import { resolveComponentPinHoles } from '../engine/breadboard';
import { buzzerAudio } from '../engine/buzzerAudio';
import { solveCircuit, type TransientMemory } from '../engine/mnaSolver';
import {
  cloudApi,
  loadLocalCircuits,
  loadLocalProgress,
  saveAutosaveCircuit,
  saveLocalCircuits,
  saveLocalProgress,
  type AuthUser,
} from '../services/storage';
import type {
  CircuitDocument,
  ComponentType,
  PlacedComponent,
  RotationDeg,
  SimulationResult,
  WireConnection,
} from '../types/circuit';

export type AppMode = 'lesson' | 'sandbox';
export type ToolMode = 'select' | 'place' | 'wire';
export type CameraPreset = 'birdseye' | 'top' | 'isometric';
export type StudioTheme = 'cute' | 'dark';

interface LabState {
  mode: AppMode;
  currentLessonId: string;
  completedLessonIds: string[];
  components: PlacedComponent[];
  wires: WireConnection[];
  simulation: SimulationResult;
  transientMemory: TransientMemory;

  // Interactive 3D tool state
  toolMode: ToolMode;
  placingType: ComponentType | null;
  placingRotation: RotationDeg;
  wireStartHole: string | null;
  wireColor: string;
  selectedId: string | null;
  hoveredHole: string | null;

  // Visual / Studio settings
  theme: StudioTheme;
  cameraPreset: CameraPreset;
  cameraTrigger: number;
  cameraControlMode: 'orbit' | 'pan';
  cameraZoomStep: { delta: number; seq: number };
  showCurrentFlow: boolean;
  flowDirection: 'conventional' | 'electron';
  isMuted: boolean;

  // Animated Lesson Demo State
  isDemoActive: boolean;
  isDemoPlaying: boolean;
  demoStepIndex: number; // -1 = cleared & ready, 0..N-1 = last applied step
  demoNarration: string | null;
  demoFocusHole: string | null;
  demoSpeedMs: number;

  // Modals & PCB Bridge
  isSchematicOpen: boolean;
  hasOpenedSchematic: boolean;
  isAuthOpen: boolean;
  isProjectsOpen: boolean;
  mobileDrawer: 'none' | 'palette' | 'inspector';

  // Persistence & Auth
  user: AuthUser | null;
  syncStatus: 'local' | 'syncing' | 'synced';
  savedCircuits: CircuitDocument[];

  // Actions
  initApp: () => Promise<void>;
  setMode: (mode: AppMode) => void;
  selectLesson: (lessonId: string) => void;
  resetCurrentLesson: () => void;
  startLessonDemo: (autoPlay?: boolean) => void;
  stepDemoNext: () => void;
  stepDemoPrev: () => void;
  jumpToDemoStep: (targetIndex: number) => void;
  setDemoSpeed: (ms: number) => void;
  toggleDemoPlay: () => void;
  stopLessonDemo: (resetToPractice?: boolean) => void;

  setToolMode: (tool: ToolMode) => void;
  startPlacing: (type: ComponentType) => void;
  rotatePlacing: () => void;
  setWireColor: (color: string) => void;
  setHoveredHole: (holeId: string | null) => void;
  setSelectedId: (id: string | null) => void;

  handleHoleClick: (holeId: string) => void;
  placeComponentAt: (type: ComponentType, anchorHole: string, rotation?: RotationDeg) => boolean;
  moveComponent: (id: string, newAnchorHole: string) => boolean;
  rotateSelectedComponent: () => void;
  updateComponentParam: (id: string, key: string, value: number | string | boolean) => void;
  toggleInteractiveComponent: (id: string) => void;
  deleteSelected: () => void;
  clearBoard: () => void;

  stepTransient: (dtSeconds: number) => void;

  setCameraPreset: (preset: CameraPreset) => void;
  setCameraControlMode: (mode: 'orbit' | 'pan') => void;
  zoomCamera: (delta: number) => void;
  toggleTheme: () => void;
  toggleCurrentFlow: () => void;
  toggleFlowDirection: () => void;
  toggleMute: () => void;

  setSchematicOpen: (open: boolean) => void;
  setAuthOpen: (open: boolean) => void;
  setProjectsOpen: (open: boolean) => void;
  setMobileDrawer: (drawer: 'none' | 'palette' | 'inspector') => void;

  // Save / Load / Export / Cloud
  saveCurrentCircuit: (name: string, description?: string) => Promise<void>;
  loadCircuitDocument: (doc: CircuitDocument) => void;
  deleteSavedCircuit: (id: string) => Promise<void>;
  exportCircuitJson: () => string;
  importCircuitJson: (raw: string) => boolean;

  // Auth
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, displayName: string) => Promise<void>;
  logout: () => Promise<void>;
}

function nextDesignator(type: ComponentType, components: PlacedComponent[]): string {
  const prefix = COMPONENT_CATALOG[type].refPrefix;
  const existingNums = components
    .filter((c) => c.designator.startsWith(prefix))
    .map((c) => Number(c.designator.slice(prefix.length)))
    .filter((n) => !Number.isNaN(n));
  const next = existingNums.length > 0 ? Math.max(...existingNums) + 1 : 1;
  return `${prefix}${next}`;
}

function syncAudio(sim: SimulationResult) {
  const buzzing = Object.values(sim.componentStates).find((s) => s.type === 'buzzer' && s.isBuzzing);
  buzzerAudio.update(Boolean(buzzing), 2400);
}

const initialProgress = typeof window !== 'undefined' ? loadLocalProgress() : { completedLessonIds: [], currentLessonId: LESSONS[0].id };
const firstLesson = LESSONS.find((l) => l.id === initialProgress.currentLessonId) ?? LESSONS[0];
const initialComponents = structuredClone(firstLesson.starterComponents);
const initialWires = structuredClone(firstLesson.starterWires);
const initialSim = solveCircuit(initialComponents, initialWires);

export const useLabStore = create<LabState>((set, get) => {
  const recompute = (
    components: PlacedComponent[],
    wires: WireConnection[],
    memory?: TransientMemory,
    dt = 0.05
  ) => {
    const prevMem = memory ?? get().transientMemory;
    const { result, nextMemory } = solveCircuit(components, wires, prevMem, dt);
    syncAudio(result);

    // Check if current lesson is now completed
    const state = get();
    let completedLessonIds = state.completedLessonIds;
    if (state.mode === 'lesson') {
      const lesson = LESSONS.find((l) => l.id === state.currentLessonId);
      if (lesson && !completedLessonIds.includes(lesson.id)) {
        const allPassed = lesson.objectives.every((obj) =>
          obj.check(components, wires, result, { openedSchematic: state.hasOpenedSchematic })
        );
        if (allPassed) {
          completedLessonIds = [...completedLessonIds, lesson.id];
          const snap = { completedLessonIds, currentLessonId: state.currentLessonId };
          saveLocalProgress(snap);
          if (state.user) {
            cloudApi.saveProgress(snap).catch(() => {});
          }
        }
      }
    }

    if (typeof window !== 'undefined') {
      saveAutosaveCircuit({
        id: 'autosave',
        name: 'Autosave',
        components,
        wires,
        updatedAt: new Date().toISOString(),
      });
    }

    set({
      components,
      wires,
      simulation: result,
      transientMemory: nextMemory,
      completedLessonIds,
    });
  };

  return {
    mode: 'lesson',
    currentLessonId: firstLesson.id,
    completedLessonIds: initialProgress.completedLessonIds,
    components: initialComponents,
    wires: initialWires,
    simulation: initialSim.result,
    transientMemory: initialSim.nextMemory,

    toolMode: 'select',
    placingType: null,
    placingRotation: 0,
    wireStartHole: null,
    wireColor: '#ef4444',
    selectedId: null,
    hoveredHole: null,

    theme:
      typeof window !== 'undefined' && localStorage.getItem('electzer_theme') === 'dark'
        ? 'dark'
        : 'cute',
    cameraPreset: 'birdseye',
    cameraTrigger: 0,
    cameraControlMode: 'orbit',
    cameraZoomStep: { delta: 0, seq: 0 },
    showCurrentFlow: true,
    flowDirection: 'conventional',
    isMuted: false,

    isDemoActive: false,
    isDemoPlaying: false,
    demoStepIndex: -1,
    demoNarration: null,
    demoFocusHole: null,
    demoSpeedMs: 2400,

    isSchematicOpen: false,
    hasOpenedSchematic: false,
    isAuthOpen: false,
    isProjectsOpen: false,
    mobileDrawer: 'none',

    user: null,
    syncStatus: 'local',
    savedCircuits: typeof window !== 'undefined' ? loadLocalCircuits() : [],

    async initApp() {
      const user = await cloudApi.me();
      if (!user) return;
      set({ user, syncStatus: 'syncing' });
      try {
        const [cloudProg, cloudCircuits] = await Promise.all([
          cloudApi.getProgress(),
          cloudApi.listCircuits(),
        ]);
        const localProg = loadLocalProgress();
        const mergedCompleted = Array.from(
          new Set([...localProg.completedLessonIds, ...cloudProg.completedLessonIds])
        );
        const mergedSnap = {
          completedLessonIds: mergedCompleted,
          currentLessonId: get().currentLessonId,
        };
        saveLocalProgress(mergedSnap);
        await cloudApi.saveProgress(mergedSnap);

        // Merge local + cloud saved circuits by ID
        const localCircuits = loadLocalCircuits();
        const byId = new Map<string, CircuitDocument>();
        for (const c of localCircuits) byId.set(c.id, c);
        for (const c of cloudCircuits) byId.set(c.id, c);
        const mergedCircuits = Array.from(byId.values()).sort((a, b) =>
          b.updatedAt.localeCompare(a.updatedAt)
        );
        saveLocalCircuits(mergedCircuits);

        set({
          completedLessonIds: mergedCompleted,
          savedCircuits: mergedCircuits,
          syncStatus: 'synced',
        });
      } catch {
        set({ syncStatus: 'local' });
      }
    },

    setMode(mode) {
      set({ mode, toolMode: 'select', placingType: null, wireStartHole: null });
    },

    selectLesson(lessonId) {
      const lesson = LESSONS.find((l) => l.id === lessonId);
      if (!lesson) return;
      const comps = structuredClone(lesson.starterComponents);
      const wires = structuredClone(lesson.starterWires);
      const snap = { completedLessonIds: get().completedLessonIds, currentLessonId: lessonId };
      saveLocalProgress(snap);
      if (get().user) cloudApi.saveProgress(snap).catch(() => {});
      set({
        mode: 'lesson',
        currentLessonId: lessonId,
        selectedId: null,
        toolMode: 'select',
        placingType: null,
        wireStartHole: null,
        hasOpenedSchematic: false,
        isDemoActive: false,
        isDemoPlaying: false,
        demoStepIndex: -1,
        demoNarration: null,
        demoFocusHole: null,
      });
      recompute(comps, wires, { capacitorVoltages: {} });
    },

    resetCurrentLesson() {
      get().selectLesson(get().currentLessonId);
    },

    startLessonDemo(autoPlay = true) {
      const lesson = LESSONS.find((l) => l.id === get().currentLessonId);
      if (!lesson || lesson.demoSteps.length === 0) return;
      set({
        isDemoActive: true,
        isDemoPlaying: autoPlay,
        demoStepIndex: -1,
        demoNarration: 'เตรียมบอร์ดว่างให้แล้ว! กำลังเริ่มประกอบทีละชิ้นให้ดูนะ~ 🎬',
        demoFocusHole: null,
        selectedId: null,
        toolMode: 'select',
        placingType: null,
        wireStartHole: null,
      });
      recompute([], [], { capacitorVoltages: {} });
      // Immediately apply step 0 after a tiny beat so the user sees the first part drop in right away!
      setTimeout(() => {
        if (get().isDemoActive && get().demoStepIndex === -1) {
          get().stepDemoNext();
        }
      }, 350);
    },

    stepDemoNext() {
      const state = get();
      const lesson = LESSONS.find((l) => l.id === state.currentLessonId);
      if (!lesson) return;
      const nextIdx = state.demoStepIndex + 1;
      if (nextIdx >= lesson.demoSteps.length) {
        set({ isDemoPlaying: false });
        return;
      }
      const step = lesson.demoSteps[nextIdx];
      let nextComps = state.components;
      let nextWires = state.wires;

      if (step.addComponent) {
        nextComps = [...nextComps, structuredClone(step.addComponent)];
      }
      if (step.addWire) {
        nextWires = [...nextWires, structuredClone(step.addWire)];
      }
      if (step.updateParam) {
        const { componentId, key, value } = step.updateParam;
        nextComps = nextComps.map((c) =>
          c.id === componentId ? { ...c, params: { ...c.params, [key]: value } } : c
        );
      }

      const isLast = nextIdx >= lesson.demoSteps.length - 1;
      set({
        demoStepIndex: nextIdx,
        demoNarration: step.narrationTh,
        demoFocusHole: step.focusHole ?? null,
        selectedId: step.addComponent?.id ?? step.updateParam?.componentId ?? null,
        isDemoPlaying: isLast ? false : state.isDemoPlaying,
      });
      recompute(nextComps, nextWires);
    },

    stepDemoPrev() {
      const state = get();
      if (state.demoStepIndex <= 0) return;
      get().jumpToDemoStep(state.demoStepIndex - 1);
    },

    jumpToDemoStep(targetIndex) {
      const state = get();
      const lesson = LESSONS.find((l) => l.id === state.currentLessonId);
      if (!lesson || lesson.demoSteps.length === 0) return;
      const clamped = Math.max(0, Math.min(lesson.demoSteps.length - 1, targetIndex));

      let comps: PlacedComponent[] = [];
      let wires: WireConnection[] = [];
      for (let i = 0; i <= clamped; i++) {
        const s = lesson.demoSteps[i];
        if (s.addComponent) comps = [...comps, structuredClone(s.addComponent)];
        if (s.addWire) wires = [...wires, structuredClone(s.addWire)];
        if (s.updateParam) {
          const { componentId, key, value } = s.updateParam;
          comps = comps.map((c) =>
            c.id === componentId ? { ...c, params: { ...c.params, [key]: value } } : c
          );
        }
      }

      const activeStep = lesson.demoSteps[clamped];
      const isLast = clamped >= lesson.demoSteps.length - 1;
      set({
        isDemoActive: true,
        isDemoPlaying: isLast ? false : state.isDemoPlaying,
        demoStepIndex: clamped,
        demoNarration: activeStep.narrationTh,
        demoFocusHole: activeStep.focusHole ?? null,
        selectedId: activeStep.addComponent?.id ?? activeStep.updateParam?.componentId ?? null,
      });
      recompute(comps, wires, { capacitorVoltages: {} });
    },

    setDemoSpeed(ms) {
      set({ demoSpeedMs: ms });
    },

    toggleDemoPlay() {
      const state = get();
      const lesson = LESSONS.find((l) => l.id === state.currentLessonId);
      if (!lesson) return;
      if (!state.isDemoActive || state.demoStepIndex >= lesson.demoSteps.length - 1) {
        get().startLessonDemo(true);
      } else {
        set({ isDemoPlaying: !state.isDemoPlaying });
      }
    },

    stopLessonDemo(resetToPractice = true) {
      if (resetToPractice) {
        get().selectLesson(get().currentLessonId);
      } else {
        set({
          isDemoActive: false,
          isDemoPlaying: false,
          demoStepIndex: -1,
          demoNarration: null,
          demoFocusHole: null,
        });
      }
    },

    setToolMode(tool) {
      set({
        toolMode: tool,
        placingType: tool === 'place' ? get().placingType : null,
        wireStartHole: null,
      });
    },

    startPlacing(type) {
      set({
        toolMode: 'place',
        placingType: type,
        placingRotation: 0,
        wireStartHole: null,
        selectedId: null,
        mobileDrawer: 'none',
      });
    },

    rotatePlacing() {
      const next = ((get().placingRotation + 90) % 360) as RotationDeg;
      set({ placingRotation: next });
    },

    setWireColor(color) {
      set({ wireColor: color, toolMode: 'wire', placingType: null });
    },

    setHoveredHole(holeId) {
      if (get().hoveredHole !== holeId) {
        set({ hoveredHole: holeId });
      }
    },

    setSelectedId(id) {
      set({ selectedId: id });
    },

    handleHoleClick(holeId) {
      const { toolMode, placingType, placingRotation, wireStartHole, wireColor, wires } = get();

      if (toolMode === 'place' && placingType) {
        const placed = get().placeComponentAt(placingType, holeId, placingRotation);
        if (placed) {
          set({ toolMode: 'select', placingType: null });
        }
        return;
      }

      if (toolMode === 'wire') {
        if (!wireStartHole) {
          set({ wireStartHole: holeId });
        } else if (wireStartHole === holeId) {
          set({ wireStartHole: null });
        } else {
          const newWire: WireConnection = {
            id: `w_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            fromHole: wireStartHole,
            toHole: holeId,
            color: wireColor,
          };
          set({ wireStartHole: null, selectedId: newWire.id });
          recompute(get().components, [...wires, newWire]);
        }
      }
    },

    placeComponentAt(type, anchorHole, rotation = 0) {
      const pinHoles = resolveComponentPinHoles(type, anchorHole, rotation);
      if (!pinHoles) return false;
      const spec = COMPONENT_CATALOG[type];
      const comps = get().components;
      const newComp: PlacedComponent = {
        id: `c_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        type,
        designator: nextDesignator(type, comps),
        anchorHole,
        rotation,
        params: structuredClone(spec.defaultParams),
      };
      set({ selectedId: newComp.id });
      recompute([...comps, newComp], get().wires);
      return true;
    },

    moveComponent(id, newAnchorHole) {
      const comps = get().components;
      const target = comps.find((c) => c.id === id);
      if (!target) return false;
      const pinHoles = resolveComponentPinHoles(target.type, newAnchorHole, target.rotation);
      if (!pinHoles) return false;
      const updated = comps.map((c) => (c.id === id ? { ...c, anchorHole: newAnchorHole } : c));
      recompute(updated, get().wires);
      return true;
    },

    rotateSelectedComponent() {
      const { selectedId, components, toolMode } = get();
      if (toolMode === 'place') {
        get().rotatePlacing();
        return;
      }
      if (!selectedId) return;
      const target = components.find((c) => c.id === selectedId);
      if (!target) return;
      const nextRot = ((target.rotation + 90) % 360) as RotationDeg;
      if (!resolveComponentPinHoles(target.type, target.anchorHole, nextRot)) return;
      const updated = components.map((c) => (c.id === selectedId ? { ...c, rotation: nextRot } : c));
      recompute(updated, get().wires);
    },

    updateComponentParam(id, key, value) {
      const updated = get().components.map((c) =>
        c.id === id ? { ...c, params: { ...c.params, [key]: value } } : c
      );
      recompute(updated, get().wires);
    },

    toggleInteractiveComponent(id) {
      const target = get().components.find((c) => c.id === id);
      if (!target) return;
      if (target.type === 'switch') {
        get().updateComponentParam(id, 'closed', !Boolean(target.params.closed));
      } else if (target.type === 'button') {
        get().updateComponentParam(id, 'pressed', !Boolean(target.params.pressed));
      }
    },

    deleteSelected() {
      const { selectedId, components, wires } = get();
      if (!selectedId) return;
      const nextComps = components.filter((c) => c.id !== selectedId);
      const nextWires = wires.filter((w) => w.id !== selectedId);
      set({ selectedId: null });
      recompute(nextComps, nextWires);
    },

    clearBoard() {
      set({ selectedId: null, wireStartHole: null, toolMode: 'select', placingType: null });
      recompute([], [], { capacitorVoltages: {} });
    },

    stepTransient(dtSeconds) {
      const { components, wires } = get();
      if (!components.some((c) => c.type === 'capacitor')) return;
      recompute(components, wires, get().transientMemory, dtSeconds);
    },

    setCameraPreset(preset) {
      set({ cameraPreset: preset, cameraTrigger: get().cameraTrigger + 1 });
    },

    setCameraControlMode(mode) {
      set({ cameraControlMode: mode });
    },

    zoomCamera(delta) {
      const prev = get().cameraZoomStep;
      set({ cameraZoomStep: { delta, seq: prev.seq + 1 } });
    },

    toggleTheme() {
      const next: StudioTheme = get().theme === 'cute' ? 'dark' : 'cute';
      if (typeof window !== 'undefined') {
        localStorage.setItem('electzer_theme', next);
      }
      set({ theme: next });
    },

    toggleCurrentFlow() {
      set({ showCurrentFlow: !get().showCurrentFlow });
    },

    toggleFlowDirection() {
      set({ flowDirection: get().flowDirection === 'conventional' ? 'electron' : 'conventional' });
    },

    toggleMute() {
      const next = !get().isMuted;
      buzzerAudio.setMuted(next);
      set({ isMuted: next });
    },

    setSchematicOpen(open) {
      const wasOpened = get().hasOpenedSchematic || open;
      set({ isSchematicOpen: open, hasOpenedSchematic: wasOpened });
      if (open) {
        // Re-check lesson objectives (e.g., Lesson 8 checks openedSchematic)
        recompute(get().components, get().wires);
      }
    },

    setAuthOpen(open) {
      set({ isAuthOpen: open });
    },

    setProjectsOpen(open) {
      set({ isProjectsOpen: open });
    },

    setMobileDrawer(drawer) {
      set({ mobileDrawer: drawer });
    },

    async saveCurrentCircuit(name, description) {
      const doc: CircuitDocument = {
        id: `proj_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name: name.trim() || 'วงจรไม่มีชื่อ',
        description: description?.trim(),
        components: structuredClone(get().components),
        wires: structuredClone(get().wires),
        updatedAt: new Date().toISOString(),
      };
      const updated = [doc, ...get().savedCircuits];
      saveLocalCircuits(updated);
      set({ savedCircuits: updated });

      if (get().user) {
        set({ syncStatus: 'syncing' });
        try {
          await cloudApi.saveCircuit(doc);
          set({ syncStatus: 'synced' });
        } catch {
          set({ syncStatus: 'local' });
        }
      }
    },

    loadCircuitDocument(doc) {
      set({
        mode: 'sandbox',
        selectedId: null,
        toolMode: 'select',
        placingType: null,
        wireStartHole: null,
        isProjectsOpen: false,
      });
      recompute(structuredClone(doc.components), structuredClone(doc.wires), { capacitorVoltages: {} });
    },

    async deleteSavedCircuit(id) {
      const updated = get().savedCircuits.filter((c) => c.id !== id);
      saveLocalCircuits(updated);
      set({ savedCircuits: updated });
      if (get().user) {
        cloudApi.deleteCircuit(id).catch(() => {});
      }
    },

    exportCircuitJson() {
      const doc: CircuitDocument = {
        id: `export_${Date.now()}`,
        name: 'Electzer Export',
        components: get().components,
        wires: get().wires,
        updatedAt: new Date().toISOString(),
      };
      return JSON.stringify(doc, null, 2);
    },

    importCircuitJson(raw) {
      try {
        const parsed = JSON.parse(raw) as Partial<CircuitDocument>;
        if (!Array.isArray(parsed.components) || !Array.isArray(parsed.wires)) return false;
        set({ mode: 'sandbox', selectedId: null });
        recompute(parsed.components, parsed.wires, { capacitorVoltages: {} });
        return true;
      } catch {
        return false;
      }
    },

    async login(email, password) {
      const user = await cloudApi.login(email, password);
      set({ user, isAuthOpen: false, syncStatus: 'syncing' });
      await get().initApp();
    },

    async register(email, password, displayName) {
      const user = await cloudApi.register(email, password, displayName);
      set({ user, isAuthOpen: false, syncStatus: 'syncing' });
      // Sync current local circuits up to new account
      for (const c of get().savedCircuits) {
        await cloudApi.saveCircuit(c).catch(() => {});
      }
      await get().initApp();
    },

    async logout() {
      await cloudApi.logout().catch(() => {});
      set({ user: null, syncStatus: 'local' });
    },
  };
});
