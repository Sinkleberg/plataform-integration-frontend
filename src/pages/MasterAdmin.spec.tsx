import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MasterAdmin } from './MasterAdmin';
import { expect, test, vi } from 'vitest';

test('renderiza o console MasterAdmin com abas e permite alternar entre elas', async () => {
  const onNavigateMock = vi.fn();
  render(<MasterAdmin onNavigate={onNavigateMock} />);

  // Verifica o cabeçalho
  expect(screen.getByText('Painel de Governança Master Admin')).toBeInTheDocument();

  // Verifica se o botão de retorno está na tela e é clicável
  const backBtn = screen.getByText('Voltar ao Hub de Projetos');
  expect(backBtn).toBeInTheDocument();
  fireEvent.click(backBtn);
  expect(onNavigateMock).toHaveBeenCalledWith('projects');

  // Inicialmente na aba de métricas
  expect(screen.getByText('Quota de Entrega de Payloads')).toBeInTheDocument();
  expect(screen.getByText('85,230 calls')).toBeInTheDocument();

  // Alterna para a aba de faturamento
  const billingTabBtn = screen.getByText('Faturamento & Financeiro (Stripe/MP)');
  fireEvent.click(billingTabBtn);

  // Verifica elementos da aba de faturamento
  expect(screen.getByText('Cobrança Recorrente')).toBeInTheDocument();
  expect(screen.getByText('Stripe Recurrent')).toBeInTheDocument();
  expect(screen.getByText('Mercado Pago')).toBeInTheDocument();

  // Verifica se o cálculo de custo de consumo variável e a taxa do payload estão corretos
  // 85230 * 0.002 = 170.46
  expect(screen.getAllByText('$170.46')[0]).toBeInTheDocument();
});

test('permite alterar plano de cobrança e simular conexão com Stripe/MercadoPago', async () => {
  render(<MasterAdmin onNavigate={vi.fn()} />);

  // Vai para a aba de faturamento
  fireEvent.click(screen.getByText('Faturamento & Financeiro (Stripe/MP)'));

  // Seleciona Mercado Pago
  const mpBtn = screen.getByText('Mercado Pago');
  fireEvent.click(mpBtn);

  // Conecta a conta de faturamento
  const connectBtn = screen.getByText('Conectar via Mercado Pago SDK');
  fireEvent.click(connectBtn);

  // Espera a mensagem de sucesso após simulação
  await waitFor(() => {
    expect(screen.getByText('Credencial de Webhook Recorrente Web verificada!')).toBeInTheDocument();
  }, { timeout: 2000 });
});
