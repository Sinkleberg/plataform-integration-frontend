import { render, screen, waitFor } from '@testing-library/react';
import { Dashboard } from './Dashboard';
import { expect, test, vi, beforeEach } from 'vitest';
import { api } from '@/api/api';

vi.mock('@/api/api', () => ({
  api: {
    get: vi.fn(),
  },
}));

vi.mock('@/store/authStore', () => ({
  useAuthStore: () => ({
    activeProjectId: 'project-123',
  }),
}));

const mockEvents = [
  { id: 1, external_id: 'evt_1', event_type: 'payment', status: 'SUCCESS', project_id: 'project-123', created_at: new Date().toISOString() },
  { id: 2, external_id: 'evt_2', event_type: 'refund', status: 'FAILED', project_id: 'project-123', created_at: new Date().toISOString() },
];

const mockIntegrations = [
  { id: 'int_1', name: 'Salesforce', project_id: 'project-123' }
];

const mockJobs = [
  { id: 10, status: 'SUCCESS', event_id: 1, created_at: new Date().toISOString() },
  { id: 11, status: 'FAILED', event_id: 2, created_at: new Date().toISOString() }
];

beforeEach(() => {
  vi.clearAllMocks();
  // Simula múltiplas chamadas consecutivas de get para os diferentes endpoints
  vi.mocked(api.get).mockImplementation(async (url: string) => {
    if (url.includes('/events')) return { data: mockEvents };
    if (url.includes('/integrations')) return { data: mockIntegrations };
    if (url.includes('/jobs')) return { data: mockJobs };
    return { data: [] };
  });
});

test('renderiza os cartões de métricas do Dashboard com sucesso', async () => {
  render(<Dashboard />);

  // Espera carregar os dados
  await waitFor(() => {
    expect(screen.getByText('Dashboard & Métricas')).toBeInTheDocument();
  });

  expect(screen.getByText('Total de Eventos')).toBeInTheDocument();

  // 2 eventos totais
  expect(screen.getByText('2')).toBeInTheDocument();
  // 50% de sucesso (1 sucesso de 2 eventos)
  expect(screen.getByText('50%')).toBeInTheDocument();
  // 1 conexão configurada
  expect(screen.getByText('1')).toBeInTheDocument();

  // Eventos e jobs recentes
  expect(screen.getByText('evt_1')).toBeInTheDocument();
  expect(screen.getByText('evt_2')).toBeInTheDocument();
  expect(screen.getByText('Job #10')).toBeInTheDocument();
  expect(screen.getByText('Job #11')).toBeInTheDocument();
});
