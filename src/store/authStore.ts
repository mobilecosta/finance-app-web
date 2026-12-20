import { create } from 'zustand';
import { authAPI } from '../services/api';

export interface User {
  id: string;
  email: string;
  name?: string;
  createdAt: string;
}

interface AuthState {
  user: User | null;
  token: string | null;
  loading: boolean;
  error: string | null;
  
  // Actions
  signin: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string, fullName?: string) => Promise<void>;
  signout: () => Promise<void>;
  loadUser: () => Promise<void>;
  clearError: () => void;
  setToken: (token: string) => void;
}

function getStoredToken(): string | null {
  const token = localStorage.getItem('authToken');
  if (!token || token === 'undefined' || token === 'null') {
    localStorage.removeItem('authToken');
    return null;
  }
  return token;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: getStoredToken(),
  loading: false,
  error: null,

  signin: async (email: string, password: string) => {
    set({ loading: true, error: null });
    try {
      const response = await authAPI.signin(email, password);
      const { token, user } = response.data;

      if (!token) {
        const message = 'Token de autenticação não recebido do servidor';
        set({ error: message, loading: false });
        throw new Error(message);
      }

      localStorage.setItem('authToken', token);
      localStorage.setItem('user', JSON.stringify(user));

      set({ token, user, loading: false });
    } catch (error: any) {
      const rawMessage = error.response?.data?.message;
      const message =
        rawMessage === 'fetch failed'
          ? 'Serviço de autenticação indisponível no momento. Tente novamente em instantes.'
          : rawMessage || error.message || 'Erro ao fazer login';
      set({ error: message, loading: false });
      throw error;
    }
  },

  signup: async (email: string, password: string, fullName?: string) => {
    set({ loading: true, error: null });
    try {
      const response = await authAPI.signup(email, password, fullName);
      const { token, user, requiresEmailConfirmation } = response.data;

      if (!token || requiresEmailConfirmation) {
        const message = 'Conta criada! Verifique seu email para confirmar o cadastro antes de fazer login.';
        set({ error: message, loading: false });
        throw new Error(message);
      }

      localStorage.setItem('authToken', token);
      localStorage.setItem('user', JSON.stringify(user));

      set({ token, user, loading: false });
    } catch (error: any) {
      const rawMessage = error.response?.data?.message;
      const message =
        rawMessage === 'fetch failed'
          ? 'Serviço de autenticação indisponível no momento. Tente novamente em instantes.'
          : rawMessage || error.message || 'Erro ao criar conta';
      set({ error: message, loading: false });
      throw error;
    }
  },

  signout: async () => {
    set({ loading: true });
    try {
      await authAPI.signout();
    } catch (error) {
      console.error('Erro ao fazer logout:', error);
    } finally {
      localStorage.removeItem('authToken');
      localStorage.removeItem('user');
      set({ user: null, token: null, loading: false });
    }
  },

  loadUser: async () => {
    set({ loading: true });
    try {
      const response = await authAPI.getUser();
      set({ user: response.data, loading: false });
    } catch (error) {
      localStorage.removeItem('authToken');
      localStorage.removeItem('user');
      set({ user: null, token: null, loading: false });
    }
  },

  clearError: () => set({ error: null }),

  setToken: (token: string) => {
    localStorage.setItem('authToken', token);
    set({ token });
  },
}));
