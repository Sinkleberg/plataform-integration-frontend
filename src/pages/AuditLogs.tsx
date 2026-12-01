// src/pages/AuditLogs.tsx
import { useState, useEffect, useCallback } from 'react';
import { RefreshCw, AlertCircle } from 'lucide-react';
import { api } from '@/api/api';
import { useAuthStore } from '@/store/authStore';

interface AuditLog {
  id: number | string;
  action: string;
  details: string | Record<string, unknown>;
  event_id: number | string | null;
  created_at: string;
}

function formatDetails(details: string | Record<string, unknown>): string {
  if (typeof details === 'string') return details;
  if (details && typeof details === 'object') {
    const maybeMessage = (details as { message?: string }).message;
    if (typeof maybeMessage === 'string' && maybeMessage.length > 0) {
      return maybeMessage;
    }
    return JSON.stringify(details);
  }
  return '';
}

export function AuditLogs() {
  const { activeProjectId } = useAuthStore();
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refreshInterval, setRefreshInterval] = useState<number>(0);
  const [manualRefreshing, setManualRefreshing] = useState(false);

  const fetchLogs = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const res = await api.get('/api/v1/audit_logs');
      setLogs(Array.isArray(res.data) ? res.data : res.data?.data || []);
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { error?: string } }; message?: string };
      setError(
        apiErr.response?.data?.error || apiErr.message || 'Falha ao carregar logs de auditoria.',
      );
    } finally {
      setLoading(false);
      setManualRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchLogs();
    }, 0);

    let pollTimer: ReturnType<typeof setInterval> | undefined;
    if (refreshInterval > 0) {
      pollTimer = setInterval(() => {
        fetchLogs(true);
      }, refreshInterval * 1000);
    }

    return () => {
      clearTimeout(timer);
      if (pollTimer) clearInterval(pollTimer);
    };
  }, [activeProjectId, refreshInterval, fetchLogs]);

  const handleManualRefresh = () => {
    setManualRefreshing(true);
    fetchLogs();
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[var(--border-hairline)] pb-4">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold uppercase tracking-tight text-[var(--ink-primary)]">
            Logs de Auditoria
          </h2>
          <p className="text-xs text-[var(--ink-secondary)] mt-1">
            Trilha imutável de ações administrativas e finalizações de pipeline por tenant.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            aria-label="Intervalo de atualização"
            value={refreshInterval}
            onChange={(e) => setRefreshInterval(Number(e.target.value))}
            className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] px-3 py-2 font-mono text-xs text-[var(--ink-primary)] outline-none"
          >
            <option value={0}>Manual</option>
            <option value={10}>Auto 10s</option>
            <option value={30}>Auto 30s</option>
            <option value={60}>Auto 60s</option>
          </select>

          <button
            type="button"
            onClick={handleManualRefresh}
            disabled={loading || manualRefreshing}
            className="px-4 py-2 bg-[var(--bg-inverted)] text-[var(--ink-inverted)] disabled:opacity-50 font-mono text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer"
          >
            <RefreshCw size={13} className={manualRefreshing ? 'animate-spin' : ''} />
            <span>Recarregar</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="border border-[var(--state-danger)] bg-[var(--bg-surface)] p-4 text-xs text-[var(--state-danger)] flex items-center gap-2">
          <AlertCircle size={14} />
          <span>{error}</span>
        </div>
      )}

      {!error && !loading && logs.length === 0 && (
        <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-10 text-center space-y-2">
          <div className="font-mono text-xs uppercase tracking-widest text-[var(--ink-muted)]">
            NENHUM REGISTRO DE AUDITORIA
          </div>
          <p className="text-sm text-[var(--ink-secondary)]">
            Eventos processados e operações de governança serão registrados aqui.
          </p>
        </div>
      )}

      {logs.length > 0 && (
        <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] divide-y divide-[var(--border-hairline)]">
          {logs.map((log) => (
            <div
              key={log.id}
              className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 hover:bg-[var(--bg-elevated)]/60 transition-colors"
            >
              <div className="space-y-1.5 min-w-0">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-wider px-2 py-0.5 border border-[var(--border-strong)] text-[var(--ink-primary)]">
                    {log.action}
                  </span>
                  {log.event_id && (
                    <span className="font-mono text-[11px] text-[var(--ink-muted)] tabular-nums">
                      EVENT #{log.event_id}
                    </span>
                  )}
                </div>
                <p className="text-xs sm:text-sm text-[var(--ink-secondary)] break-words">
                  {formatDetails(log.details)}
                </p>
              </div>
              <div className="font-mono text-[11px] text-[var(--ink-muted)] tabular-nums shrink-0">
                {new Date(log.created_at).toLocaleString('pt-BR')}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
