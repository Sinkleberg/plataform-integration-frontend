import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { expect, test, vi, beforeEach, afterEach } from 'vitest';
import { Home } from './Home';

vi.mock('@/components/PulsarCanvas', () => ({
  PulsarCanvas: () => <div data-testid="pulsar-canvas" />,
}));

vi.mock('@/api/api', () => ({
  api: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

vi.mock('@/store/authStore', () => ({
  useAuthStore: () => ({
    setAuth: vi.fn(),
    setUser: vi.fn(),
  }),
}));

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  vi.unstubAllEnvs();
});

test('mantém a tela inicial limpa, aponta SOBRE para /sobre e oculta sandbox sem env demo', () => {
  vi.stubEnv('VITE_DEMO_EMAIL', '');
  vi.stubEnv('VITE_DEMO_PASSWORD', '');

  render(
    <MemoryRouter>
      <Home darkMode={true} setDarkMode={vi.fn()} />
    </MemoryRouter>,
  );

  const sobreLink = screen.getByRole('link', { name: 'SOBRE' });
  expect(sobreLink).toHaveAttribute('href', '/sobre');
  expect(document.getElementById('overview')).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'PREENCHER CREDENCIAIS DEMO' })).not.toBeInTheDocument();
});

test('exibe e preenche credenciais demo apenas quando configuradas via env', () => {
  vi.stubEnv('VITE_DEMO_EMAIL', 'sandbox@example.com');
  vi.stubEnv('VITE_DEMO_PASSWORD', 'secret-demo-123');

  render(
    <MemoryRouter>
      <Home darkMode={true} setDarkMode={vi.fn()} />
    </MemoryRouter>,
  );

  fireEvent.click(screen.getByRole('button', { name: 'PREENCHER CREDENCIAIS DEMO' }));

  const emailInput = document.getElementById('login-email') as HTMLInputElement;
  const passwordInput = document.getElementById('login-password') as HTMLInputElement;

  expect(emailInput.value).toBe('sandbox@example.com');
  expect(passwordInput.value).toBe('secret-demo-123');
});
