import { create } from 'zustand';
import { AppState, CompanyData, SectorData, Worker } from '@/types';
import { getPolicies } from '../config/policies';

const INITIAL_STATE: AppState = {
  step: 'UPLOAD',
  company: { name: '', code: '', description: '' },
  sectors: [],
  workers: [],
  currentSectorIdx: 0,
  currentFunctionIdx: 0,
  currentHazardIdx: 0,
  technicianName: '',
  technicianSignature: '',
};

const PERSIST_KEY = 'appState_v1';

const serializeState = (state: AppState): AppState => {
  return {
    ...state,
    sectors: state.sectors.map((s) => ({
      ...s,
      photos: [], // evitar estourar localStorage com imagens
      functions: s.functions.map((f) => ({
        ...f,
        machinePhotos: [],
        chemicalPhotos: [],
      })),
    })),
  };
};

const loadInitialState = (): AppState => {
  if (typeof window === 'undefined') return INITIAL_STATE;
  try {
    const raw = window.localStorage.getItem(PERSIST_KEY);
    if (!raw) return INITIAL_STATE;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return INITIAL_STATE;
    
    // Sanitize loaded state to avoid crashes
    const sanitized = { ...INITIAL_STATE, ...parsed };
    
    // Ensure arrays don't contain null/undefined and have required props
    if (Array.isArray(sanitized.sectors)) {
      sanitized.sectors = sanitized.sectors
        .filter((s: any) => s && typeof s === 'object')
        .map((s: any) => ({ ...s, name: s.name || '' }));
    } else {
      sanitized.sectors = [];
    }

    if (Array.isArray(sanitized.workers)) {
      sanitized.workers = sanitized.workers
        .filter((w: any) => w && typeof w === 'object')
        .map((w: any) => ({ ...w, name: w.name || '' }));
    } else {
      sanitized.workers = [];
    }

    // Ensure company exists and has name
    if (!sanitized.company || typeof sanitized.company !== 'object') {
      sanitized.company = { ...INITIAL_STATE.company };
    } else {
      sanitized.company = { 
        ...INITIAL_STATE.company, 
        ...sanitized.company,
        name: sanitized.company.name || '' 
      };
    }

    return sanitized;
  } catch {
    return INITIAL_STATE;
  }
};

type Store = {
  state: AppState;
  setState: (updater: (prev: AppState) => AppState) => void;
  setStep: (step: AppState['step']) => void;
  updateCompany: (field: keyof CompanyData, value: string) => void;
  updateCurrentSector: (field: keyof SectorData, value: any) => void;
  toggleWorkerSelected: (workerId: string) => void;
  setWorkers: (workers: Worker[]) => void;
  updateWorkerSignature: (workerId: string, signature: string) => void;
  updateTechnicianSignature: (signature: string) => void;
  validateWorkerSignatures: () => { ok: boolean; message: string };
};

export const useAppStore = create<Store>((set, get) => ({
  state: loadInitialState(),
  setState: (updater) => set(({ state }) => ({ state: updater(state) })),
  setStep: (step) => set(({ state }) => ({ state: { ...state, step } })),
  updateCompany: (field, value) =>
    set(({ state }) => ({ state: { ...state, company: { ...state.company, [field]: value } } })),
  updateCurrentSector: (field, value) =>
    set(({ state }) => {
      const newSectors = [...state.sectors];
      newSectors[state.currentSectorIdx] = {
        ...newSectors[state.currentSectorIdx],
        [field]: value,
      };
      return { state: { ...state, sectors: newSectors } };
    }),
  toggleWorkerSelected: (workerId) =>
    set(({ state }) => ({
      state: {
        ...state,
        workers: state.workers.map((w) =>
          w.id === workerId ? { ...w, selected: !w.selected } : w,
        ),
      },
    })),
  setWorkers: (workers) => set(({ state }) => ({ state: { ...state, workers } })),
  updateWorkerSignature: (workerId, signature) =>
    set(({ state }) => ({
      state: {
        ...state,
        workers: state.workers.map((w) => (w.id === workerId ? { ...w, signature } : w)),
      },
    })),
  updateTechnicianSignature: (signature) =>
    set(({ state }) => ({ state: { ...state, technicianSignature: signature } })),
  validateWorkerSignatures: () => {
    const { state } = get();
    const selectedWorkers = state.workers.filter((w) => w.selected);
    const signedWorkers = selectedWorkers.filter((w) => !!w.signature);
    const count = selectedWorkers.length;
    const signed = signedWorkers.length;
    const policies = getPolicies();
    const ok = policies.signatures.validate(count, signed);
    const message = policies.signatures.message(count, signed);
    return { ok, message };
  },
}));

// Persistência em LocalStorage
if (typeof window !== 'undefined') {
  try {
    useAppStore.subscribe((store) => {
      const toSave = serializeState(store.state);
      window.localStorage.setItem(PERSIST_KEY, JSON.stringify(toSave));
    });
  } catch {}
}
