// src/components/events/eventPresets.ts

export interface EventPreset {
  id: string;
  label: string;
  eventType: string;
  payload: Record<string, unknown>;
}

/** Presets de payload compatíveis com os mapeamentos padrão de demonstração. */
export const EVENT_PRESETS: EventPreset[] = [
  {
    id: 'order.paid',
    label: 'Pedido Pago',
    eventType: 'order.paid',
    payload: {
      data: {
        id: 'ORD-2026-001',
        status: 'paid',
        amount: 19900,
        customer: { email: 'cto@acme.dev' },
      },
    },
  },
  {
    id: 'customer.created',
    label: 'Cliente Criado',
    eventType: 'customer.created',
    payload: {
      data: {
        id: 'CUS-2026-042',
        name: 'Acme Corp',
        email: 'ops@acme.dev',
        tier: 'enterprise',
      },
    },
  },
  {
    id: 'invoice.overdue',
    label: 'Fatura Vencida',
    eventType: 'invoice.overdue',
    payload: {
      data: {
        id: 'INV-2026-099',
        status: 'overdue',
        amount: 45000,
        due_days: 7,
      },
    },
  },
];

/**
 * Gera um external_id único para evitar colisão acidental de idempotência.
 *
 * @param prefix Prefixo legível do identificador
 */
export function generateExternalId(prefix = 'evt_sim'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}
