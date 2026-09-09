// src/components/MappingBuilder.spec.tsx
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { MappingBuilder } from './MappingBuilder';
import { expect, test, vi, beforeEach } from 'vitest';
import { api } from '@/api/api';

vi.mock('@/api/api', () => ({
  api: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

let mockRole = 'master_admin';

vi.mock('@/store/authStore', () => ({
  useAuthStore: () => ({
    activeProjectId: 'project-123',
    user: { role: mockRole },
  }),
}));

const mockIntegrations = [
  { id: 'int-1', name: 'Salesforce CRM', system_type: 'salesforce', project_id: 'project-123' },
  { id: 'int-2', name: 'Webhook Slack', system_type: 'webhook', project_id: 'project-123' },
];

beforeEach(() => {
  mockRole = 'master_admin';
  vi.clearAllMocks();
  vi.mocked(api.get).mockResolvedValue({ data: mockIntegrations });
});

test('renderiza os campos estruturais do novo MappingBuilder corretamente', async () => {
  render(<MappingBuilder />);
  
  // Aguarda carregar as integrações
  await waitFor(() => {
    expect(screen.getByText('Conexão de Destino')).toBeInTheDocument();
  });

  expect(screen.getByText('Fase 1 — Builder de Mapeamentos (JSONB Contract)')).toBeInTheDocument();
  expect(screen.getByPlaceholderText('Ex: Criar Lead Salesforce ou Ingerir Cliente')).toBeInTheDocument();
  expect(screen.getByPlaceholderText('Ex: create_account ou delivery_completed')).toBeInTheDocument();

  // Verifica se as conexões mockadas aparecem no select
  expect(screen.getByRole('option', { name: 'Salesforce CRM (SALESFORCE)' })).toBeInTheDocument();
  expect(screen.getByRole('option', { name: 'Webhook Slack (WEBHOOK)' })).toBeInTheDocument();
});

test('exibe presets de objetos Salesforce ao selecionar a conexao Salesforce', async () => {
  render(<MappingBuilder />);

  await waitFor(() => {
    expect(screen.getByText('Conexão de Destino')).toBeInTheDocument();
  });

  const selects = screen.getAllByRole('combobox');
  fireEvent.change(selects[0], { target: { value: 'int-1' } });

  await waitFor(() => {
    expect(screen.getByText('Objeto Alvo (Salesforce SObject)')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Account' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Lead' })).toBeInTheDocument();
  });

  // Clica no preset Lead
  fireEvent.click(screen.getByRole('button', { name: 'Lead' }));
  
  const targetInput = screen.getByPlaceholderText('Ex: Account, Lead, Contact') as HTMLInputElement;
  expect(targetInput.value).toBe('Lead');
});

test('exibe alerta de leitura e oculta formulario para perfil operador', async () => {
  mockRole = 'regular';
  render(<MappingBuilder />);

  await waitFor(() => {
    expect(screen.getByText('Acesso de Leitura Ativo.')).toBeInTheDocument();
  });

  expect(screen.queryByText('Conexão de Destino')).not.toBeInTheDocument();
});

test('exibe formulario para perfil admin_customer', async () => {
  mockRole = 'admin_customer';
  render(<MappingBuilder />);

  await waitFor(() => {
    expect(screen.getByText('Conexão de Destino')).toBeInTheDocument();
  });

  expect(screen.queryByText('Acesso de Leitura Ativo.')).not.toBeInTheDocument();
});