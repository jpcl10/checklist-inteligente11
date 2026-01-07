import { create } from 'zustand';

export type ToastType = 'success' | 'error' | 'info' | 'warning' | 'loading';

export interface Toast {
  id: string;
  type: ToastType;
  message: string;
  duration?: number;
}

type ToastStore = {
  toasts: Toast[];
  add: (t: Omit<Toast, 'id'>) => string;
  remove: (id: string) => void;
  clear: () => void;
};

export const useToastStore = create<ToastStore>((set, get) => ({
  toasts: [],
  add: (t) => {
    const id = Math.random().toString(36).slice(2);
    const duration = t.type === 'loading' ? undefined : (t.duration ?? 4000);
    const toast = { id, ...t, duration };
    set(({ toasts }) => ({ toasts: [...toasts, toast] }));
    if (duration) {
      setTimeout(() => {
        const { toasts } = get();
        if (toasts.find((x) => x.id === id)) {
          get().remove(id);
        }
      }, duration);
    }
    return id;
  },
  remove: (id) => set(({ toasts }) => ({ toasts: toasts.filter((x) => x.id !== id) })),
  clear: () => set(() => ({ toasts: [] })),
}));
