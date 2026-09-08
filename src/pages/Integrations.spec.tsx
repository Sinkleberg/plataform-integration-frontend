import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { Integrations } from './Integrations';
import { expect, test, vi, beforeEach } from 'vitest';
import { api } from '@/api/api';

vi.mock('@/api/api', () => ({
  api: {
    get: vi.fn(),
    post: vi.fn(),
    delete: vi.fn(),
  },
}));

let mockRole = 'master_admin';

vi.mock('@/store/authStore', () => ({
  useAuthStore: () => ({
    activeProjectId: 'project-999',
    user: { role: mockRole },
  }),
}));

const mockIntegrations = [
  { 
    id: 'conn_1', 
    name: 'Salesforce Prod CRM', 
    system_type: 'salesforce', 
    project_id: 'project-999',
    created_at: new Date().toISOString(),
    credentials: { instance_url: 'https://prod.salesforce.com' }
  },
  { 
    id: 'conn_2', 
    name: 'Webhook Slack Alertas', 
    system_type: 'webhook', 
    project_id: 'project-999',
    created_at: new Date().toISOString(),
    credentials: { url: 'https://hooks.slack.com/services/abc' }
  },
  { 
    id: 'conn_other_project', 
    name: 'Outro Projeto Webhook', 
    system_type: 'webhook', 
    project_id: 'project-777',
    created_at: new Date().toISOString()
  }
];

beforeEach(() => {
  mockRole = 'master_admin';
  vi.clearAllMocks();
  vi.mocked(api.get).mockResolvedValue({ data: mockIntegrations });
  vi.stubGlobal('confirm', () => true);
  vi.stubGlobal('alert', vi.fn());
});

test('renderiza as conexões de saída e permite filtrá-las pelo projeto ativo', async () => {
  render(<Integrations />);

  // Espera carregar os dados
  await waitFor(() => {
    expect(screen.getByText('Salesforce Prod CRM')).toBeInTheDocument();
  });

  expect(screen.getByText('Webhook Slack Alertas')).toBeInTheDocument();

  // Conexões de outros projetos NÃO devem ser renderizadas
  expect(screen.queryByText('Outro Projeto Webhook')).not.toBeInTheDocument();
});

test('simula o teste de handshake de uma conexão de saída', async () => {
  vi.mocked(api.post).mockResolvedValue({ 
    data: { success: true, message: 'Handshake verificado com sucesso!', latency_ms: 45, tested_at: new Date().toISOString() } 
  });
  render(<Integrations />);

  await waitFor(() => {
    expect(screen.getByText('Salesforce Prod CRM')).toBeInTheDocument();
  });

  const testButtons = screen.getAllByText('Testar Conexão');
  expect(testButtons.length).toBe(2);

  // Executa teste no primeiro item
  fireEvent.click(testButtons[0]);

  // Aguarda chamada real da API e abertura do modal customizado da aplicação
  await waitFor(() => {
    expect(api.post).toHaveBeenCalledWith('/api/v1/integrations/conn_1/test');
    expect(screen.getByText('Canal Conectado com Sucesso')).toBeInTheDocument();
  });
});

test('permite excluir uma conexão de saída', async () => {
  vi.mocked(api.delete).mockResolvedValue({ data: { success: true } });
  render(<Integrations />);

  await waitFor(() => {
    expect(screen.getByText('Salesforce Prod CRM')).toBeInTheDocument();
  });

  const deleteButtons = screen.getAllByText('Excluir');
  fireEvent.click(deleteButtons[0]);

  // Modal customizado abre -> clica em Sim, Remover
  const confirmBtn = screen.getByText('Sim, Remover');
  fireEvent.click(confirmBtn);

  await waitFor(() => {
    expect(api.delete).toHaveBeenCalledWith('/api/v1/integrations/conn_1');
  });
});

test('exibe alerta de leitura e oculta botoes de criacao/edicao/exclusao para perfil operador', async () => {
  mockRole = 'regular';
  render(<Integrations />);

  await waitFor(() => {
    expect(screen.getByText('Acesso de Leitura Ativo.')).toBeInTheDocument();
  });

  // Não deve renderizar botão de nova conexão
  expect(screen.queryByText('Nova Conexão')).not.toBeInTheDocument();

  // Não deve renderizar botões de Editar ou Excluir
  expect(screen.queryByText('Editar')).not.toBeInTheDocument();
  expect(screen.queryByText('Excluir')).not.toBeInTheDocument();
});

test('permite criar/editar para perfil admin_customer', async () => {
  mockRole = 'admin_customer';
  render(<Integrations />);

  await waitFor(() => {
    expect(screen.getByText('Salesforce Prod CRM')).toBeInTheDocument();
  });

  expect(screen.queryByText('Acesso de Leitura Ativo.')).not.toBeInTheDocument();
  expect(screen.getAllByText('Excluir').length).toBeGreaterThan(0);
});
