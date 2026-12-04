import { describe, expect, test, afterEach, vi } from 'vitest';
import { getApiBaseUrl, getDemoCredentials } from './env';

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('getApiBaseUrl', () => {
  test('remove sufixo /api/v1 e barras finais de VITE_API_URL', () => {
    vi.stubEnv('VITE_API_URL', 'https://api.example.com/api/v1/');
    expect(getApiBaseUrl()).toBe('https://api.example.com');
  });

  test('usa fallback de desenvolvimento quando VITE_API_URL está vazia', () => {
    vi.stubEnv('VITE_API_URL', '');
    expect(getApiBaseUrl()).toBe('http://localhost:3000');
  });
});

describe('getDemoCredentials', () => {
  test('retorna null quando email ou senha não estão definidos', () => {
    vi.stubEnv('VITE_DEMO_EMAIL', '');
    vi.stubEnv('VITE_DEMO_PASSWORD', 'secret');
    expect(getDemoCredentials()).toBeNull();
  });

  test('retorna credenciais aparadas quando ambas as variáveis estão configuradas', () => {
    vi.stubEnv('VITE_DEMO_EMAIL', ' demo@hub.dev ');
    vi.stubEnv('VITE_DEMO_PASSWORD', ' pass123 ');
    expect(getDemoCredentials()).toEqual({ email: 'demo@hub.dev', password: 'pass123' });
  });
});
