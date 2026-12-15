import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { Events } from './Events';
import { expect, test, vi, beforeEach } from 'vitest';
import { api } from '@/api/api';

vi.mock('@/api/api', () => ({
  api: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

vi.mock('@/store/authStore', () => ({
  useAuthStore: () => ({
    activeProjectId: 'project-123',
  }),
}));

const mockEvents = [
  {
    id: 1,
    external_id: 'evt_abc123',
    event_type: 'order_created',
    status: 'SUCCESS',
    project_id: 'project-123',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 2,
    external_id: 'evt_xyz789',
    event_type: 'user_registered',
    status: 'FAILED',
    project_id: 'project-123',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }
];

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(api.get).mockResolvedValue({ data: mockEvents });
});

test('renderiza a listagem de eventos com sucesso', async () => {
  render(<Events />);

  // Verifica cabeçalho
  expect(screen.getByText('Mesa de Eventos')).toBeInTheDocument();

  // Espera carregar a lista de eventos
  await waitFor(() => {
    expect(screen.getByText('evt_abc123')).toBeInTheDocument();
  });

  expect(screen.getByText('evt_xyz789')).toBeInTheDocument();
  expect(screen.getByText('SUCCESS')).toBeInTheDocument();
  expect(screen.getByText('FAILED')).toBeInTheDocument();
});

test('permite atualizar manualmente a mesa de eventos', async () => {
  render(<Events />);

  await waitFor(() => {
    expect(screen.getByText('evt_abc123')).toBeInTheDocument();
  });

  const refreshBtn = screen.getByRole('button', { name: /recarregar/i });
  fireEvent.click(refreshBtn);

  expect(api.get).toHaveBeenCalledWith('/api/v1/events', {
    params: { project_id: 'project-123' },
  });
});
