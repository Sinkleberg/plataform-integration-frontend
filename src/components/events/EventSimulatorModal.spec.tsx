// src/components/events/EventSimulatorModal.spec.tsx
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { expect, test, vi, beforeEach } from 'vitest';
import axios from 'axios';
import { api } from '@/api/api';
import { EventSimulatorModal } from './EventSimulatorModal';

vi.mock('axios', () => ({
  default: {
    post: vi.fn(),
  },
}));

vi.mock('@/api/api', () => ({
  api: {
    get: vi.fn(),
  },
}));

const project = {
  id: 'proj-1',
  name: 'E-commerce Events Hub',
  api_key: 'pk_sim_secret_123',
};

beforeEach(() => {
  vi.clearAllMocks();
});

test('alterna presets e valida JSON inválido antes de disparar HTTP', async () => {
  render(<EventSimulatorModal project={project} onClose={vi.fn()} pollIntervalMs={0} />);

  fireEvent.click(screen.getByRole('button', { name: 'Cliente Criado' }));
  expect(screen.getByLabelText(/EVENT TYPE/i)).toHaveValue('customer.created');

  fireEvent.change(screen.getByLabelText(/PAYLOAD JSON/i), { target: { value: '{invalido' } });
  fireEvent.click(screen.getByRole('button', { name: /Disparar Evento/i }));

  expect(await screen.findByText(/Payload JSON inválido/i)).toBeInTheDocument();
  expect(axios.post).not.toHaveBeenCalled();
});

test('dispara POST /api/v1/events com X-API-KEY e acompanha status SUCCESS do worker', async () => {
  const onEventSent = vi.fn();
  vi.mocked(axios.post).mockResolvedValue({
    status: 202,
    data: { status: 'PENDING', message: 'Evento recebido e encaminhado para a fila de processamento.' },
  });
  vi.mocked(api.get).mockImplementation((url: string) => {
    if (url === '/api/v1/events') {
      return Promise.resolve({
        data: { data: [{ id: 'evt-uuid-1', external_id: 'evt_test_99', status: 'SUCCESS' }] },
      });
    }
    return Promise.resolve({
      data: {
        id: 'evt-uuid-1',
        status: 'SUCCESS',
        jobs: [{ id: 'job-1', status: 'success', error_message: 'Webhook entregue com sucesso (HTTP 200)' }],
      },
    });
  });

  render(<EventSimulatorModal project={project} onClose={vi.fn()} onEventSent={onEventSent} pollIntervalMs={0} />);

  fireEvent.change(screen.getByLabelText(/EXTERNAL ID/i), { target: { value: 'evt_test_99' } });
  fireEvent.click(screen.getByRole('button', { name: /Disparar Evento/i }));

  await waitFor(() => {
    expect(axios.post).toHaveBeenCalledWith(
      expect.stringMatching(/\/api\/v1\/events$/),
      expect.objectContaining({
        event: expect.objectContaining({
          external_id: 'evt_test_99',
          event_type: 'order.paid',
        }),
      }),
      expect.objectContaining({
        headers: expect.objectContaining({ 'X-API-KEY': 'pk_sim_secret_123' }),
      }),
    );
  });

  expect(await screen.findByText(/HTTP 202 — ACEITO NA FILA/i)).toBeInTheDocument();
  expect(await screen.findByText(/Webhook entregue com sucesso/i)).toBeInTheDocument();
  expect(onEventSent).toHaveBeenCalled();
});

test('exibe alerta de idempotência quando backend retorna HTTP 409', async () => {
  vi.mocked(axios.post).mockRejectedValue({
    response: {
      status: 409,
      data: { message: 'Este external_id já foi processado anteriormente por este projeto.' },
    },
  });

  render(<EventSimulatorModal project={project} onClose={vi.fn()} pollIntervalMs={0} />);
  fireEvent.click(screen.getByRole('button', { name: /Disparar Evento/i }));

  expect(await screen.findByText(/HTTP 409 — IDEMPOTÊNCIA/i)).toBeInTheDocument();
  expect(screen.getByText(/external_id já foi processado anteriormente/i)).toBeInTheDocument();
});
