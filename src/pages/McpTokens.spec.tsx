// src/pages/McpTokens.spec.tsx
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { expect, test, vi, beforeEach } from 'vitest';
import { McpTokens } from './McpTokens';
import { api } from '@/api/api';

vi.mock('@/api/api', () => ({
  api: {
    get: vi.fn(),
    post: vi.fn(),
    delete: vi.fn(),
  },
}));

let mockRole = 'admin_customer';

vi.mock('@/store/authStore', () => ({
  useAuthStore: () => ({
    user: { role: mockRole, email: 'admin@hub.dev' },
  }),
}));

const existingTokens = [
  {
    id: 'tok-active-1',
    name: 'Cursor Ops',
    token_prefix: 'pi_mcp_12345678',
    scopes: ['events:read', 'connectors:read'],
    active: true,
    expires_at: null,
    last_used_at: null,
    revoked_at: null,
    created_at: new Date().toISOString(),
  },
  {
    id: 'tok-revoked-2',
    name: 'Antigo Bot',
    token_prefix: 'pi_mcp_deadbeef',
    scopes: ['events:read'],
    active: false,
    expires_at: null,
    last_used_at: null,
    revoked_at: new Date().toISOString(),
    created_at: new Date().toISOString(),
  },
];

beforeEach(() => {
  vi.clearAllMocks();
  mockRole = 'admin_customer';
  vi.mocked(api.get).mockResolvedValue({ data: existingTokens });
});

test('lista tokens, cria novo token com segredo único e revoga token ativo', async () => {
  vi.mocked(api.post).mockResolvedValue({
    data: {
      id: 'tok-new-3',
      name: 'Claude Ops',
      token_prefix: 'pi_mcp_new12345',
      scopes: ['events:read', 'events:retry', 'connectors:read'],
      active: true,
      expires_at: new Date().toISOString(),
      last_used_at: null,
      revoked_at: null,
      created_at: new Date().toISOString(),
      token: 'pi_mcp_new1234567890abcdef',
    },
  });
  vi.mocked(api.delete).mockResolvedValue({
    data: {
      id: 'tok-new-3',
      name: 'Claude Ops',
      token_prefix: 'pi_mcp_new12345',
      scopes: ['events:read', 'events:retry', 'connectors:read'],
      active: false,
      expires_at: new Date().toISOString(),
      last_used_at: null,
      revoked_at: new Date().toISOString(),
      created_at: new Date().toISOString(),
    },
  });

  render(<McpTokens />);

  await waitFor(() => {
    expect(screen.getByText('Cursor Ops')).toBeInTheDocument();
  });
  expect(screen.getByText('ATIVO')).toBeInTheDocument();
  expect(screen.getByText('REVOGADO')).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: /Novo Token MCP/i }));
  fireEvent.change(screen.getByLabelText(/NOME DO AGENTE/i), { target: { value: 'Claude Ops' } });
  fireEvent.click(screen.getByRole('checkbox', { name: /events:retry/i }));
  fireEvent.click(screen.getByRole('button', { name: /Gerar Token/i }));

  await waitFor(() => {
    expect(api.post).toHaveBeenCalledWith('/api/v1/agent_tokens', {
      agent_token: expect.objectContaining({
        name: 'Claude Ops',
        expires_in_days: 30,
        scopes: expect.arrayContaining(['events:read', 'connectors:read', 'events:retry']),
      }),
    });
  });

  expect(await screen.findByText(/TOKEN MCP EMITIDO/i)).toBeInTheDocument();
  expect(screen.getByText('pi_mcp_new1234567890abcdef')).toBeInTheDocument();

  const revokeButtons = screen.getAllByRole('button', { name: /Revogar/i });
  fireEvent.click(revokeButtons[0]);

  await waitFor(() => {
    expect(api.delete).toHaveBeenCalled();
  });
});

test('bloqueia operador regular sem consultar API de tokens', () => {
  mockRole = 'regular';
  render(<McpTokens />);

  expect(screen.getByText(/ACESSO RESTRITO/i)).toBeInTheDocument();
  expect(api.get).not.toHaveBeenCalled();
});
