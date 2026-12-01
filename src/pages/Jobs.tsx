// src/pages/Jobs.tsx
import { useState, useEffect, useCallback } from 'react';
import { RefreshCw, AlertCircle, X } from 'lucide-react';
import { api } from '@/api/api';
import { useAuthStore } from '@/store/authStore';

interface Job {
  id: number | string;
  status: string;
  error_message: string | null;
  event_id: number | string;
  created_at: string;
  updated_at: string;
}

function jobStatusColor(status: string): string {
  const s = status.toUpperCase();
  if (s === 'SUCCESS') return 'var(--state-success)';
  if (s === 'FAILED') return 'var(--state-danger)';
  return 'var(--state-warn)';
}

export function Jobs() {
  const { activeProjectId } = useAuthStore();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState<string>('');
  const [refreshInterval, setRefreshInterval] = useState<number>(0);
  const [manualRefreshing, setManualRefreshing] = useState(false);
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);

  const fetchJobs = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      setError(null);
      try {
        const params: Record<string, string> = {};
        if (statusFilter) params.status = statusFilter;

        const res = await api.get('/api/v1/jobs', { params });
        setJobs(Array.isArray(res.data) ? res.data : res.data?.data || []);
      } catch (err: unknown) {
        const apiErr = err as { response?: { data?: { error?: string } }; message?: string };
        setError(
          apiErr.response?.data?.error || apiErr.message || 'Falha ao carregar fila de despachos.',
        );
      } finally {
        setLoading(false);
        setManualRefreshing(false);
      }
    },
    [statusFilter],
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchJobs();
    }, 0);

    let pollTimer: ReturnType<typeof setInterval> | undefined;
    if (refreshInterval > 0) {
      pollTimer = setInterval(() => {
        fetchJobs(true);
      }, refreshInterval * 1000);
    }

    return () => {
      clearTimeout(timer);
      if (pollTimer) clearInterval(pollTimer);
    };
  }, [activeProjectId, refreshInterval, fetchJobs]);

  const handleManualRefresh = () => {
    setManualRefreshing(true);
    fetchJobs();
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[var(--border-hairline)] pb-4">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold uppercase tracking-tight text-[var(--ink-primary)]">
            Fila de Despachos (Jobs)
          </h2>
          <p className="text-xs text-[var(--ink-secondary)] mt-1">
            Status de entrega assíncrona executada pelo Solid Queue para cada conector ativo.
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

      <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 flex items-end gap-4">
        <div className="min-w-[180px]">
          <label
            htmlFor="jobs-status-filter"
            className="block font-mono text-[10px] uppercase tracking-widest text-[var(--ink-muted)] mb-1"
          >
            STATUS DO JOB
          </label>
          <select
            id="jobs-status-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full bg-[var(--bg-ground)] border border-[var(--border-strong)] px-3 py-1.5 font-mono text-xs text-[var(--ink-primary)] outline-none"
          >
            <option value="">Todos</option>
            <option value="SUCCESS">SUCCESS</option>
            <option value="FAILED">FAILED</option>
          </select>
        </div>
      </div>

      {error && (
        <div className="border border-[var(--state-danger)] bg-[var(--bg-surface)] p-4 text-xs text-[var(--state-danger)] flex items-center gap-2">
          <AlertCircle size={14} />
          <span>{error}</span>
        </div>
      )}

      {!error && !loading && jobs.length === 0 && (
        <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-10 text-center space-y-2">
          <div className="font-mono text-xs uppercase tracking-widest text-[var(--ink-muted)]">
            NENHUM JOB DE DESPACHO ENCONTRADO
          </div>
          <p className="text-sm text-[var(--ink-secondary)]">
            Os registros de despacho aparecem automaticamente após o processamento de eventos mapeados.
          </p>
        </div>
      )}

      {jobs.length > 0 && (
        <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-elevated)] font-mono text-[10px] uppercase tracking-widest text-[var(--ink-muted)]">
                <th className="py-3 px-4">Job ID</th>
                <th className="py-3 px-4">Event ID</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Retorno / Log</th>
                <th className="py-3 px-4">Execução</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)] text-xs">
              {jobs.map((job) => (
                <tr key={job.id} className="hover:bg-[var(--bg-elevated)]/60 transition-colors">
                  <td className="py-3 px-4 font-mono text-[var(--ink-primary)] tabular-nums">
                    #{job.id}
                  </td>
                  <td className="py-3 px-4 font-mono text-[var(--ink-secondary)] tabular-nums">
                    {job.event_id}
                  </td>
                  <td className="py-3 px-4">
                    <span className="inline-flex items-center gap-2 font-mono text-[11px] uppercase">
                      <span
                        className="w-2 h-2 inline-block"
                        style={{ backgroundColor: jobStatusColor(job.status) }}
                      />
                      <span>{job.status}</span>
                    </span>
                  </td>
                  <td className="py-3 px-4 font-mono text-[11px] text-[var(--ink-secondary)] max-w-md truncate">
                    {job.error_message ? (
                      <button
                        type="button"
                        onClick={() => setSelectedJob(job)}
                        className="text-left hover:text-[var(--ink-primary)] underline cursor-pointer truncate max-w-md block"
                      >
                        {job.error_message}
                      </button>
                    ) : (
                      <span className="text-[var(--ink-muted)]">—</span>
                    )}
                  </td>
                  <td className="py-3 px-4 font-mono text-[var(--ink-muted)] tabular-nums">
                    {new Date(job.created_at).toLocaleString('pt-BR')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selectedJob && (
        <div
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg border border-[var(--border-strong)] bg-[var(--bg-surface)]">
            <div className="px-5 py-4 border-b border-[var(--border-hairline)] flex items-center justify-between">
              <div className="font-mono text-xs uppercase tracking-widest">
                LOG DO JOB #{selectedJob.id}
              </div>
              <button
                type="button"
                onClick={() => setSelectedJob(null)}
                aria-label="Fechar log"
                className="p-1.5 border border-[var(--border-hairline)] cursor-pointer"
              >
                <X size={14} />
              </button>
            </div>
            <div className="p-5">
              <pre className="p-4 bg-[var(--bg-ground)] border border-[var(--border-hairline)] font-mono text-xs whitespace-pre-wrap text-[var(--ink-primary)]">
                {selectedJob.error_message}
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
