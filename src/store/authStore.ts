import { create } from 'zustand';

type AuthState = {
  token: string | null;
  role: string | null;
  tenantId: string | null;
  setAuth: (token: string, role: string, tenantId?: string) => void;
  logout: () => void;
};

const KEY = 'auth_v1';

const load = (): { token: string | null; role: string | null; tenantId: string | null } => {
  if (typeof window === 'undefined') return { token: null, role: null, tenantId: null };
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return { token: null, role: null, tenantId: null };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return { token: null, role: null, tenantId: null };
    return { token: parsed.token ?? null, role: parsed.role ?? null, tenantId: parsed.tenantId ?? null };
  } catch {
    return { token: null, role: null, tenantId: null };
  }
};

export const useAuthStore = create<AuthState>((set) => ({
  token: load().token,
  role: load().role,
  tenantId: load().tenantId,
  setAuth: (token, role, tenantId) => {
    set({ token, role, tenantId: tenantId ?? 'default' });
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(KEY, JSON.stringify({ token, role, tenantId: tenantId ?? 'default' }));
      } catch {}
    }
  },
  logout: () => {
    set({ token: null, role: null, tenantId: null });
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.removeItem(KEY);
      } catch {}
    }
  },
}));
