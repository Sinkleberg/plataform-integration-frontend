// src/config/env.ts

export interface DemoCredentials {
  email: string;
  password: string;
}

/**
 * Resolve a URL base da API removendo sufixos /api/v1 ou barras finais.
 * Em produção sem VITE_API_URL configurada, usa a própria origem do navegador
 * sem embutir localhost no bundle final.
 */
export function getApiBaseUrl(): string {
  const devFallback = import.meta.env.DEV ? 'http://localhost:3000' : '';
  const originFallback = typeof window !== 'undefined' ? window.location.origin : '';
  const rawUrl = import.meta.env.VITE_API_URL?.trim() || devFallback || originFallback;

  return rawUrl.replace(/\/+api\/+v1\/?$/i, '').replace(/\/+$/, '');
}

/**
 * Retorna credenciais de sandbox apenas quando explicitamente configuradas
 * via variáveis de ambiente (VITE_DEMO_EMAIL e VITE_DEMO_PASSWORD).
 */
export function getDemoCredentials(): DemoCredentials | null {
  const email = import.meta.env.VITE_DEMO_EMAIL?.trim();
  const password = import.meta.env.VITE_DEMO_PASSWORD?.trim();

  if (!email || !password) {
    return null;
  }

  return { email, password };
}
