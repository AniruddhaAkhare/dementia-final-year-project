import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User, UserRole } from '@/types';
import { authApi } from '@/api/auth';

interface AuthStore {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;

  login: (email: string, password: string) => Promise<UserRole>;
  register: (form: Record<string, unknown>) => Promise<void>;
  logout: () => Promise<void>;
  fetchMe: () => Promise<void>;
  setToken: (token: string) => void;
}

export const useAuthStore = create<AuthStore>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: false,

      setToken: (token: string) => {
        localStorage.setItem('access_token', token);
        set({ token });
      },

      login: async (email: string, password: string): Promise<UserRole> => {
        set({ isLoading: true });
        try {
          const tokenRes = await authApi.login(email, password);
          localStorage.setItem('access_token', tokenRes.access_token);
          set({ token: tokenRes.access_token });

          const user = await authApi.me();
          set({ user, isAuthenticated: true, isLoading: false });
          return user.role;
        } catch (err) {
          set({ isLoading: false });
          throw err;
        }
      },

      register: async (form: Record<string, unknown>): Promise<void> => {
        set({ isLoading: true });
        try {
          await authApi.register(form as any);
          set({ isLoading: false });
        } catch (err) {
          set({ isLoading: false });
          throw err;
        }
      },

      logout: async (): Promise<void> => {
        await authApi.logout();
        localStorage.removeItem('access_token');
        set({ user: null, token: null, isAuthenticated: false });
      },

      fetchMe: async (): Promise<void> => {
        const token = localStorage.getItem('access_token');
        if (!token) return;
        try {
          const user = await authApi.me();
          set({ user, token, isAuthenticated: true });
        } catch {
          set({ user: null, token: null, isAuthenticated: false });
          localStorage.removeItem('access_token');
        }
      },
    }),
    {
      name: 'neuroai-auth',
      partialize: (state: any) => ({ token: state.token, user: state.user, isAuthenticated: state.isAuthenticated }),
    }
  )
);
