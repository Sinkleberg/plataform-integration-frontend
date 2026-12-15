import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { expect, test, vi, beforeEach } from 'vitest';
import { Projects } from './Projects';
import { api } from '@/api/api';

vi.mock('@/api/api', () => ({
  api: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

const mockSetActiveProject = vi.fn();
let mockRole = 'admin_customer';

vi.mock('@/store/authStore', () => ({
  useAuthStore: () => ({
    activeProjectId: null,
    setActiveProject: mockSetActiveProject,
    user: { role: mockRole },
  }),
}));

const mockProjects = [
  {
    id: 'proj-uuid-1',
    name: 'E-commerce Events Hub',
    api_key: 'pk_live_1234567890abcdef',
  },
];

beforeEach(() => {
  vi.clearAllMocks();
  mockRole = 'admin_customer';
  vi.mocked(api.get).mockResolvedValue({ data: mockProjects });
});

test('renderiza projetos, revela X-API-KEY, exibe cURL e ativa projeto', async () => {
  render(<Projects />);

  await waitFor(() => {
    expect(screen.getByText('E-commerce Events Hub')).toBeInTheDocument();
  });

  expect(screen.queryByText('pk_live_1234567890abcdef')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Exibir chave' }));
  expect(screen.getByText('pk_live_1234567890abcdef')).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'cURL' }));
  expect(screen.getByText(/POST .*\/api\/v1\/events/)).toBeInTheDocument();
  expect(screen.getByText(/"event":\{"external_id":"evt_demo_1"/)).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: /Simular Evento/i }));
  expect(screen.getByRole('dialog', { name: /Simulador de ingestão/i })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: /Fechar simulador/i }));

  fireEvent.click(screen.getByRole('button', { name: 'Ativar Projeto' }));
  expect(mockSetActiveProject).toHaveBeenCalledWith('proj-uuid-1');
});

test('oculta criação e cURL quando operador tem perfil regular', async () => {
  mockRole = 'regular';
  render(<Projects />);

  await waitFor(() => {
    expect(screen.getByText('E-commerce Events Hub')).toBeInTheDocument();
  });

  expect(screen.queryByRole('button', { name: /Novo Projeto/i })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'cURL' })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /Simular Evento/i })).not.toBeInTheDocument();
});
