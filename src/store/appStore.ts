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
    return { ...INITIAL_STATE, ...parsed };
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
