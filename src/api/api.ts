// src/api/api.ts
import axios from 'axios';
import { useAuthStore } from '../store/authStore';

const getCleanBaseUrl = (): string => {
  const envUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000';
  return envUrl.replace(/\/+api\/+v1\/?$/i, '').replace(/\/+$/, '');
};

export const api = axios.create({
  baseURL: getCleanBaseUrl(),
});

// Injeta token JWT e garante a sanitização de baseURL e url em tempo de execução
api.interceptors.request.use((config) => {
  if (config.baseURL) {
    config.baseURL = config.baseURL.replace(/\/+api\/+v1\/?$/i, '').replace(/\/+$/, '');
  }
  if (config.url?.startsWith('/api/v1/api/v1')) {
    config.url = config.url.replace(/^\/api\/v1/, '');
  }
  const token = useAuthStore.getState().token;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Decisão 1B: captura novo token do header Authorization quando o servidor o emite
// Decisão 5A: guard clause — não redireciona se já estiver sem sessão (evita loop)
api.interceptors.response.use(
  (response) => {
    const newToken = response.headers['authorization']?.replace('Bearer ', '');
    if (newToken) {
      useAuthStore.setState({ token: newToken });
      localStorage.setItem('jwt_token', newToken);
    }
    return response;
  },
  (error) => {
    const isUnauthenticated = error.response?.status === 401;
    const hasSession = !!useAuthStore.getState().token;

    // Só faz logout e redireciona se havia uma sessão ativa (evita loop na tela de login)
    if (isUnauthenticated && hasSession) {
      useAuthStore.getState().logout();
      window.location.href = '/';
    }
    return Promise.reject(error);
  }
);