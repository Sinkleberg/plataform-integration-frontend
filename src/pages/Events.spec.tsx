import { render, screen, waitFor, fireEvent, within } from '@testing-library/react';
import { Events } from './Events';
import { expect, test, vi, beforeEach } from 'vitest';
import { api } from '@/api/api';

vi.mock('@/api/api', () => ({
  api: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

let mockRole = 'admin_customer';

vi.mock('@/store/authStore', () => ({
  useAuthStore: () => ({
    activeProjectId: 'project-123',
    user: { role: mockRole },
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

// jsdom does not implement the native dialog commands. Browser checks cover focus and Escape.
if (!HTMLDialogElement.prototype.showModal) {
  HTMLDialogElement.prototype.showModal = function () { this.open = true; };
  HTMLDialogElement.prototype.close = function () { this.open = false; };
}

beforeEach(() => {
  mockRole = 'admin_customer';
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

const deadLetter = {
  id: 3,
  external_id: 'evt_order_dlq',
  event_type: 'order.accepted',
  status: 'DEAD_LETTER',
  project_id: 'project-123',
  created_at: '2026-12-16T14:00:00Z',
  updated_at: '2026-12-16T14:05:00Z',
  retry_count: 3,
  dead_lettered_at: '2026-12-16T14:05:00Z',
  payload: { order_id: 'WL-1002' },
};

function setupDeadLetterApi() {
  let detail = { ...deadLetter, dead_lettered_at: deadLetter.dead_lettered_at as string | null };
  vi.mocked(api.get).mockImplementation(async (url, config) => {
    if (url === '/api/v1/projects') return { data: [] };
    if (url === '/api/v1/events/3') return { data: detail };
    const result = [...mockEvents, detail, { ...deadLetter, id: 4, project_id: 'other-project', external_id: 'evt_other_project' }];
    const { status } = config?.params as { status?: string } | undefined ?? {};
    return { data: { data: status ? result.filter((row) => row.status === status) : result } };
  });
  vi.mocked(api.post).mockImplementation(async () => {
    detail = { ...detail, status: 'PENDING', retry_count: 0, dead_lettered_at: null };
    return { data: { message: 'Evento enfileirado para reprocessamento.', event_id: detail.id } };
  });
}

async function inspectDeadLetter() {
  const row = await screen.findByRole('row', { name: /evt_order_dlq/i });
  fireEvent.click(within(row).getByRole('button', { name: 'Inspecionar' }));
  return screen.findByRole('dialog', { name: 'evt_order_dlq' });
}

test('filtra DEAD_LETTER e reprocessa o evento uma vez, atualizando o painel', async () => {
  setupDeadLetterApi();
  render(<Events />);
  expect(await screen.findByText('evt_order_dlq')).toBeInTheDocument();
  expect(screen.queryByText('evt_other_project')).not.toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('STATUS'), { target: { value: 'DEAD_LETTER' } });
  await waitFor(() => {
    expect(api.get).toHaveBeenCalledWith('/api/v1/events', {
      params: { project_id: 'project-123', status: 'DEAD_LETTER' },
    });
    expect(screen.queryByText('evt_abc123')).not.toBeInTheDocument();
  });

  const dialog = await inspectDeadLetter();
  expect(within(dialog).getByText('DEAD_LETTER')).toBeInTheDocument();
  expect(within(dialog).getByText('Novas tentativas').nextElementSibling).toHaveTextContent('3');
  expect(within(dialog).getByText('Entrada na fila de falhas').nextElementSibling?.firstElementChild)
    .toHaveAttribute('datetime', deadLetter.dead_lettered_at);
  const retry = within(dialog).getByRole('button', { name: 'Reprocessar' });
  fireEvent.click(retry);
  fireEvent.click(retry);
  await waitFor(() => {
    expect(within(dialog).getByRole('status')).toHaveTextContent('Evento enfileirado para reprocessamento.');
    expect(within(dialog).getByText('PENDING')).toBeInTheDocument();
    expect(within(dialog).getByText('Novas tentativas').nextElementSibling).toHaveTextContent('0');
    expect(within(dialog).queryByText('Entrada na fila de falhas')).not.toBeInTheDocument();
    expect(within(dialog).queryByRole('button', { name: 'Reprocessar' })).not.toBeInTheDocument();
    expect(screen.queryByRole('row', { name: /evt_order_dlq/i })).not.toBeInTheDocument();
  });
  expect(api.post).toHaveBeenCalledExactlyOnceWith('/api/v1/events/3/retry');
});

test('mantém o estado DEAD_LETTER e permite tentar novamente quando o reprocessamento falha', async () => {
  setupDeadLetterApi();
  vi.mocked(api.post).mockRejectedValueOnce({ response: { data: { error: 'Evento indisponível.' } } });
  render(<Events />);
  const dialog = await inspectDeadLetter();
  fireEvent.click(within(dialog).getByRole('button', { name: 'Reprocessar' }));
  expect(await within(dialog).findByRole('alert')).toHaveTextContent('Evento indisponível.');
  expect(within(dialog).getByText('DEAD_LETTER')).toBeInTheDocument();
  expect(within(dialog).getByRole('button', { name: 'Reprocessar' })).toBeEnabled();
});

test('permite a leitura da DLQ sem oferecer reprocessamento ao operador regular', async () => {
  mockRole = 'regular';
  setupDeadLetterApi();
  render(<Events />);
  const dialog = await inspectDeadLetter();
  expect(within(dialog).getByText('DEAD_LETTER')).toBeInTheDocument();
  expect(within(dialog).queryByRole('button', { name: 'Reprocessar' })).not.toBeInTheDocument();
  expect(api.post).not.toHaveBeenCalled();
});

test('preserva reprocessamento para FAILED e o oculta para SUCCESS', async () => {
  vi.mocked(api.get).mockImplementation(async (url) => {
    if (url === '/api/v1/events/1') return { data: mockEvents[0] };
    if (url === '/api/v1/events/2') return { data: mockEvents[1] };
    return { data: mockEvents };
  });
  render(<Events />);
  const failed = await screen.findByRole('row', { name: /evt_xyz789/i });
  fireEvent.click(within(failed).getByRole('button', { name: 'Inspecionar' }));
  const dialog = await screen.findByRole('dialog', { name: 'evt_xyz789' });
  expect(within(dialog).getByRole('button', { name: 'Reprocessar' })).toBeInTheDocument();
  fireEvent.click(within(dialog).getByRole('button', { name: 'Fechar detalhes' }));
  const success = screen.getByRole('row', { name: /evt_abc123/i });
  fireEvent.click(within(success).getByRole('button', { name: 'Inspecionar' }));
  const completed = await screen.findByRole('dialog', { name: 'evt_abc123' });
  expect(within(completed).queryByRole('button', { name: 'Reprocessar' })).not.toBeInTheDocument();
});
