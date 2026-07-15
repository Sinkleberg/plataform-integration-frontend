// src/store/authStore.ts
import { create } from 'zustand';

interface User {
  id: number;
  email: string;
  role: 'regular' | 'master_admin';
}

interface AuthState {
  token: string | null;
  user: User | null;
  activeProjectId: string | null;
  setAuth: (token: string, user: User) => void;
  setActiveProject: (projectId: string) => void;
  logout: () => void;
}

// Lê user_data do localStorage de forma segura (pode já existir de sessões anteriores)
function readUser(): User | null {
  try {
    const raw = localStorage.getItem('user_data');
    return raw ? (JSON.parse(raw) as User) : null;
  } catch {
    return null;
  }
}

export const useAuthStore = create<AuthState>((set) => ({
  token: localStorage.getItem('jwt_token'),
  user: readUser(),
  activeProjectId: localStorage.getItem('active_project_id'),

  setAuth: (token, user) => {
    localStorage.setItem('jwt_token', token);
    // Guardamos apenas o necessário — nunca credenciais sensíveis
    localStorage.setItem('user_data', JSON.stringify({ id: user.id, email: user.email, role: user.role }));
    set({ token, user });
  },

  setActiveProject: (activeProjectId) => {
    localStorage.setItem('active_project_id', activeProjectId);
    set({ activeProjectId });
  },

  logout: () => {
    // Limpa apenas as chaves da aplicação, sem risco de apagar dados de terceiros
    localStorage.removeItem('jwt_token');
    localStorage.removeItem('user_data');
    localStorage.removeItem('active_project_id');
    set({ token: null, user: null, activeProjectId: null });
  },
}));