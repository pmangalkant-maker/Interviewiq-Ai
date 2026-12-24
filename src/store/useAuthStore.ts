import { create } from 'zustand';
import { api, setInMemoryToken } from '../services/api';
import type { User } from '../types/api';

type ThemeMode = 'light' | 'dark';

function readInitialTheme(): ThemeMode {
  try {
    const saved = window.localStorage.getItem('iq_theme');
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // ignore storage errors
  }
  return 'light';
}

function applyThemeClass(mode: ThemeMode): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (mode === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
  try {
    window.localStorage.setItem('iq_theme', mode);
  } catch {
    // ignore
  }
}

interface AuthState {
  user: User | null;
  initialized: boolean;
  loading: boolean;
  theme: ThemeMode;
  initialize: () => Promise<void>;
  setSession: (user: User, token?: string) => void;
  setUser: (user: User) => void;
  logout: () => Promise<void>;
  setTheme: (mode: ThemeMode) => void;
  toggleTheme: () => void;
}

const initialTheme = readInitialTheme();
applyThemeClass(initialTheme);

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  initialized: false,
  loading: false,
  theme: initialTheme,

  initialize: async () => {
    set({ loading: true });
    try {
      const res = await api.get<{ success: true; data: { user: User } }>('/auth/me');
      set({ user: res.data.data.user, initialized: true, loading: false });
    } catch {
      setInMemoryToken(null);
      set({ user: null, initialized: true, loading: false });
    }
  },

  setSession: (user, token) => {
    if (token) setInMemoryToken(token);
    set({ user, initialized: true, loading: false });
  },

  setUser: (user) => {
    set({ user });
  },

  logout: async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // clear local state even if network call fails
    }
    setInMemoryToken(null);
    set({ user: null, initialized: true });
  },

  setTheme: (mode) => {
    applyThemeClass(mode);
    set({ theme: mode });
  },

  toggleTheme: () => {
    set((state) => {
      const next: ThemeMode = state.theme === 'dark' ? 'light' : 'dark';
      applyThemeClass(next);
      return { theme: next };
    });
  },
}));
