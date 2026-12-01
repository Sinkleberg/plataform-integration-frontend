// src/components/integrations/ConnectionTestModal.tsx
import { CheckCircle2, AlertCircle, Loader2, X } from 'lucide-react';

export interface TestModalData {
  open: boolean;
  loading: boolean;
  integrationId: string;
  integrationName: string;
  systemType: string;
  success?: boolean;
  message?: string;
  latency_ms?: number;
  tested_at?: string;
  details?: Record<string, string>;
  rawResponse?: Record<string, unknown>;
}

interface ConnectionTestModalProps {
  modal: TestModalData;
  onClose: () => void;
}

export function ConnectionTestModal({ modal, onClose }: ConnectionTestModalProps) {
  if (!modal.open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Resultado do teste de conexão"
    >
      <div className="w-full max-w-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--ink-primary)]">
        <div className="px-5 py-4 border-b border-[var(--border-hairline)] flex items-center justify-between">
          <div>
            <div className="font-mono text-[11px] uppercase tracking-widest text-[var(--ink-muted)]">
              HANDSHAKE // {modal.systemType.toUpperCase()}
            </div>
            <h3 className="text-sm font-semibold text-[var(--ink-primary)] mt-0.5">
              {modal.integrationName}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar modal"
            className="p-1.5 border border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer"
          >
            <X size={15} />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {modal.loading ? (
            <div className="py-8 flex flex-col items-center justify-center gap-3 text-xs font-mono text-[var(--ink-secondary)]">
              <Loader2 size={22} className="animate-spin text-[var(--hub-supabase)]" />
              <span>EXECUTANDO HANDSHAKE EXTERNO...</span>
            </div>
          ) : (
            <>
              <div
                className="border p-4 flex items-start gap-3"
                style={{
                  borderColor: modal.success ? 'var(--state-success)' : 'var(--state-danger)',
                }}
              >
                {modal.success ? (
                  <CheckCircle2 size={18} style={{ color: 'var(--state-success)' }} className="flex-shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle size={18} style={{ color: 'var(--state-danger)' }} className="flex-shrink-0 mt-0.5" />
                )}
                <div>
                  <div className="font-mono text-xs font-semibold uppercase tracking-wide">
                    {modal.success ? 'Canal Conectado com Sucesso' : 'Falha na Comunicação'}
                  </div>
                  <p className="text-xs text-[var(--ink-secondary)] mt-1">{modal.message}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 border border-[var(--border-hairline)] divide-x divide-[var(--border-hairline)] font-mono text-xs">
                <div className="p-3">
                  <div className="text-[10px] uppercase text-[var(--ink-muted)]">LATÊNCIA</div>
                  <div className="tabular-nums font-semibold mt-0.5">
                    {modal.latency_ms !== undefined ? `${modal.latency_ms} ms` : '—'}
                  </div>
                </div>
                <div className="p-3">
                  <div className="text-[10px] uppercase text-[var(--ink-muted)]">HORÁRIO</div>
                  <div className="tabular-nums mt-0.5 truncate">
                    {modal.tested_at ? new Date(modal.tested_at).toLocaleTimeString('pt-BR') : '—'}
                  </div>
                </div>
              </div>

              {modal.details && Object.keys(modal.details).length > 0 && (
                <div className="border border-[var(--border-hairline)] divide-y divide-[var(--border-hairline)]">
                  {Object.entries(modal.details).map(([k, v]) => (
                    <div key={k} className="px-3 py-2 flex items-center justify-between gap-4 font-mono text-[11px]">
                      <span className="text-[var(--ink-muted)] uppercase">{k}</span>
                      <span className="text-[var(--ink-primary)] truncate">{String(v)}</span>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>

        <div className="px-5 py-3 border-t border-[var(--border-hairline)] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 bg-[var(--bg-inverted)] text-[var(--ink-inverted)] font-mono text-xs uppercase tracking-wider cursor-pointer"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}
