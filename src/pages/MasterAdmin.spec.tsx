import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MasterAdmin } from './MasterAdmin';
import { expect, test, describe, vi, beforeEach } from 'vitest';
import { api } from '@/api/api';

vi.mock('@/api/api', () => ({
  api: {
    get: vi.fn(),
    post: vi.fn()
  }
}));

describe('MasterAdmin Console', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (api.get as ReturnType<typeof vi.fn>).mockImplementation((url: string) => {
      if (url === '/api/v1/customers') {
        return Promise.resolve({
          data: [
            { id: 1, name: 'Acme Corp', slug: 'acme-corp', status: 'active', projects_count: 2, users_count: 5, created_at: '2026-01-01T00:00:00Z' }
          ]
        });
      }
      if (url === '/api/v1/users') {
        return Promise.resolve({
          data: [
            { id: 10, email: 'admin@acme.com', role: 'admin_customer', customer_id: 1, customer_name: 'Acme Corp', created_at: '2026-01-01T00:00:00Z' }
          ]
        });
      }
      if (url === '/api/v1/projects') {
        return Promise.resolve({ data: [{ id: 1, name: 'ERP Integration' }] });
      }
      if (url === '/api/v1/events') {
        return Promise.resolve({ data: [{ id: 100, status: 'SUCCESS' }] });
      }
      return Promise.resolve({ data: [] });
    });
  });

  test('renderiza o console MasterAdmin e navega pelas abas', async () => {
    const onNavigateMock = vi.fn();
    render(<MasterAdmin onNavigate={onNavigateMock} />);

    // Cabeçalho
    expect(await screen.findByText('Painel de Governança Master Admin')).toBeInTheDocument();

    // Botão de retorno
    const backBtn = screen.getByText('Voltar ao Hub de Projetos');
    expect(backBtn).toBeInTheDocument();
    fireEvent.click(backBtn);
    expect(onNavigateMock).toHaveBeenCalledWith('projects');

    // Aba padrão: Tenants
    expect(await screen.findByText('Acme Corp')).toBeInTheDocument();

    // Alterna para Usuários
    const usersTab = screen.getByRole('button', { name: /Usuários da Plataforma/i });
    fireEvent.click(usersTab);
    expect(await screen.findByText('admin@acme.com')).toBeInTheDocument();

    // Alterna para Telemetria
    const metricsTab = screen.getByRole('button', { name: /Consumo & Telemetria/i });
    fireEvent.click(metricsTab);
    expect(screen.getByText('Volume Global de Transmissão de Payloads')).toBeInTheDocument();

    // Alterna para Billing
    const billingTab = screen.getByRole('button', { name: /Faturamento & Billing/i });
    fireEvent.click(billingTab);
    expect(screen.getByText('Cobrança Recorrente')).toBeInTheDocument();
  });

  test('permite abrir modal e cadastrar nova organização (Tenant)', async () => {
    (api.post as ReturnType<typeof vi.fn>).mockResolvedValue({
      data: { id: 2, name: 'Logística LTDA', slug: 'logistica-ltda' }
    });

    render(<MasterAdmin onNavigate={vi.fn()} />);

    // Espera os dados carregarem
    expect(await screen.findByText('Acme Corp')).toBeInTheDocument();

    // Clica no botão de criar tenant
    const createBtn = screen.getByText('Novo Tenant / Organização');
    fireEvent.click(createBtn);

    // Digita o nome do tenant
    const input = screen.getByPlaceholderText('ex: Acme Global Logistics');
    fireEvent.change(input, { target: { value: 'Logística LTDA' } });

    // Envia o formulário
    const submitBtn = screen.getByText('Salvar Tenant');
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith('/api/v1/customers', {
        customer: { name: 'Logística LTDA' }
      });
    });
  });
});
