// src/pages/Events.tsx
import { useState, useEffect, useCallback } from 'react';
import {
  RefreshCw,
  Copy,
  Check,
  Eye,
  RotateCw,
  Loader2,
  X,
  AlertCircle,
  CheckCircle2,
  Send,
} from 'lucide-react';
import { api } from '@/api/api';
import { useAuthStore } from '@/store/authStore';
import { EventSimulatorModal, type SimulatorProject } from '@/components/events/EventSimulatorModal';

interface Job {
  id: number | string;
  status: string;
  error_message: string | null;
  created_at: string;
}

interface EventDetail {
  id: number | string;
  external_id: string;
  event_type: string;
  status: string;
  project_id: number | string;
  created_at: string;
  updated_at: string;
  payload?: unknown;
  jobs?: Job[];
}

function statusColor(status: string): string {
  const s = status.toUpperCase();
  if (s === 'SUCCESS') return 'var(--state-success)';
  if (s === 'FAILED') return 'var(--state-danger)';
  return 'var(--state-warn)';
}

export function Events() {
  const { activeProjectId, user } = useAuthStore();
  const isWritable = user?.role === 'master_admin' || user?.role === 'admin_customer';
  const [activeProject, setActiveProject] = useState<SimulatorProject | null>(null);
  const [simulatorOpen, setSimulatorOpen] = useState(false);
  const [events, setEvents] = useState<EventDetail[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState<string>('');
  const [typeFilter, setTypeFilter] = useState<string>('');
  const [refreshInterval, setRefreshInterval] = useState<number>(0);
  const [manualRefreshing, setManualRefreshing] = useState(false);

  const [selectedEventId, setSelectedEventId] = useState<number | string | null>(null);
  const [eventDetail, setEventDetail] = useState<EventDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [copied, setCopied] = useState(false);

  const [retrying, setRetrying] = useState(false);
  const [retryStatus, setRetryStatus] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const fetchEvents = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      setError(null);
      try {
        const params: Record<string, string> = {};
        if (activeProjectId) params.project_id = String(activeProjectId);
        if (statusFilter) params.status = statusFilter;
        if (typeFilter) params.event_type = typeFilter;

        const res = await api.get('/api/v1/events', { params });
        const rawEvents = Array.isArray(res.data) ? res.data : res.data?.data || [];
        const filtered = rawEvents.filter(
          (e: EventDetail) => String(e.project_id) === String(activeProjectId),
        );
        setEvents(filtered);
      } catch (err: unknown) {
        const apiErr = err as { response?: { data?: { error?: string } }; message?: string };
        setError(apiErr.response?.data?.error || apiErr.message || 'Falha ao carregar eventos.');
      } finally {
        setLoading(false);
        setManualRefreshing(false);
      }
    },
    [activeProjectId, statusFilter, typeFilter],
  );

  const fetchEventDetail = useCallback(async (id: number | string) => {
    setLoadingDetail(true);
    setRetryStatus(null);
    try {
      const res = await api.get(`/api/v1/events/${id}`);
      setEventDetail(res.data);
    } catch (err: unknown) {
      console.error('Erro ao buscar detalhes do evento:', err);
    } finally {
      setLoadingDetail(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchEvents();
    }, 0);

    let pollTimer: ReturnType<typeof setInterval> | undefined;
    if (refreshInterval > 0) {
      pollTimer = setInterval(() => {
        fetchEvents(true);
        if (selectedEventId) fetchEventDetail(selectedEventId);
      }, refreshInterval * 1000);
    }

    return () => {
      clearTimeout(timer);
      if (pollTimer) clearInterval(pollTimer);
    };
  }, [refreshInterval, selectedEventId, fetchEvents, fetchEventDetail]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (selectedEventId) {
        fetchEventDetail(selectedEventId);
      } else {
        setEventDetail(null);
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [selectedEventId, fetchEventDetail]);

  useEffect(() => {
    if (!isWritable || !activeProjectId) return;
    let active = true;
    api
      .get('/api/v1/projects')
      .then((res) => {
        if (!active) return;
        const list: SimulatorProject[] = Array.isArray(res.data) ? res.data : [];
        const match = list.find((p) => String(p.id) === String(activeProjectId) && !!p.api_key);
        setActiveProject(match || null);
      })
      .catch(() => {
        if (active) setActiveProject(null);
      });
    return () => {
      active = false;
    };
  }, [isWritable, activeProjectId]);

  const simulatorTarget =
    isWritable && activeProject && String(activeProject.id) === String(activeProjectId)
      ? activeProject
      : null;

  const handleRetry = async (id: number | string) => {
    setRetrying(true);
    setRetryStatus(null);
    try {
      const res = await api.post(`/api/v1/events/${id}/retry`);
      setRetryStatus({ type: 'success', message: res.data?.message || 'Evento re-enfileirado.' });
      await fetchEventDetail(id);
      await fetchEvents(true);
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { error?: string } }; message?: string };
      setRetryStatus({
        type: 'error',
        message: apiErr.response?.data?.error || apiErr.message || 'Falha ao reprocessar evento.',
      });
    } finally {
      setRetrying(false);
    }
  };

  const handleManualRefresh = () => {
    setManualRefreshing(true);
    fetchEvents();
    if (selectedEventId) fetchEventDetail(selectedEventId);
  };

  const copyPayload = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[var(--border-hairline)] pb-4">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold uppercase tracking-tight text-[var(--ink-primary)]">
            Mesa de Eventos
          </h2>
          <p className="text-xs text-[var(--ink-secondary)] mt-1">
            Registro imutável de ingestões recebidas via <code className="font-mono">X-API-KEY</code> com inspeção de payload e reprocessamento.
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

          {simulatorTarget && (
            <button
              type="button"
              onClick={() => setSimulatorOpen(true)}
              className="px-3.5 py-2 border border-[var(--border-strong)] hover:bg-[var(--bg-elevated)] font-mono text-xs font-semibold uppercase tracking-wider text-[var(--ink-primary)] inline-flex items-center gap-2 cursor-pointer"
            >
              <Send size={13} />
              <span>Simular Evento</span>
            </button>
          )}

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

      {/* Filters */}
      <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 flex flex-wrap items-end gap-4">
        <div className="min-w-[160px]">
          <label
            htmlFor="events-status-filter"
            className="block font-mono text-[10px] uppercase tracking-widest text-[var(--ink-muted)] mb-1"
          >
            STATUS
          </label>
          <select
            id="events-status-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full bg-[var(--bg-ground)] border border-[var(--border-strong)] px-3 py-1.5 font-mono text-xs text-[var(--ink-primary)] outline-none"
          >
            <option value="">Todos</option>
            <option value="SUCCESS">SUCCESS (Sucesso)</option>
            <option value="PENDING">PENDING (Na fila)</option>
            <option value="PROCESSING">PROCESSING (Processando)</option>
            <option value="FAILED">FAILED (Falhou)</option>
          </select>
        </div>

        <div className="min-w-[220px] flex-1 max-w-sm">
          <label
            htmlFor="events-type-filter"
            className="block font-mono text-[10px] uppercase tracking-widest text-[var(--ink-muted)] mb-1"
          >
            EVENT TYPE
          </label>
          <input
            id="events-type-filter"
            type="text"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            placeholder="ex: order.paid"
            className="w-full bg-[var(--bg-ground)] border border-[var(--border-strong)] px-3 py-1.5 font-mono text-xs text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] outline-none"
          />
        </div>
      </div>

      {error && (
        <div className="border border-[var(--state-danger)] bg-[var(--bg-surface)] p-4 text-xs text-[var(--state-danger)] flex items-center gap-2">
          <AlertCircle size={14} />
          <span>{error}</span>
        </div>
      )}

      {!error && events.length === 0 && !loading && (
        <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-10 text-center space-y-2">
          <div className="font-mono text-xs uppercase tracking-widest text-[var(--ink-muted)]">
            NENHUM EVENTO REGISTRADO
          </div>
          <p className="text-sm text-[var(--ink-secondary)]">
            Envie um payload para <code className="font-mono">POST /api/v1/events</code> usando a API Key do projeto ativo.
          </p>
          {simulatorTarget && (
            <button
              type="button"
              onClick={() => setSimulatorOpen(true)}
              className="mt-2 px-4 py-2 bg-[var(--bg-inverted)] text-[var(--ink-inverted)] font-mono text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer"
            >
              <Send size={13} />
              <span>Simular Evento</span>
            </button>
          )}
        </div>
      )}

      {events.length > 0 && (
        <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-elevated)] font-mono text-[10px] uppercase tracking-widest text-[var(--ink-muted)]">
                <th className="py-3 px-4">External ID</th>
                <th className="py-3 px-4">Event Type</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Recebido em</th>
                <th className="py-3 px-4 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)] text-xs">
              {events.map((evt) => (
                <tr key={evt.id} className="hover:bg-[var(--bg-elevated)]/60 transition-colors">
                  <td className="py-3 px-4 font-mono text-[var(--ink-primary)]">{evt.external_id}</td>
                  <td className="py-3 px-4 font-mono text-[var(--ink-secondary)]">{evt.event_type}</td>
                  <td className="py-3 px-4">
                    <span className="inline-flex items-center gap-2 font-mono text-[11px] uppercase">
                      <span
                        className="w-2 h-2 inline-block"
                        style={{ backgroundColor: statusColor(evt.status) }}
                      />
                      <span>{evt.status}</span>
                    </span>
                  </td>
                  <td className="py-3 px-4 font-mono text-[var(--ink-muted)] tabular-nums">
                    {new Date(evt.created_at).toLocaleString('pt-BR')}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => setSelectedEventId(evt.id)}
                      className="px-3 py-1 border border-[var(--border-strong)] hover:border-[var(--ink-primary)] font-mono text-[11px] uppercase tracking-wider text-[var(--ink-primary)] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Eye size={12} />
                      <span>Inspecionar</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Event Detail Modal */}
      {selectedEventId && (
        <div
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-2xl max-h-[85vh] overflow-y-auto border border-[var(--border-strong)] bg-[var(--bg-surface)]">
            <div className="px-5 py-4 border-b border-[var(--border-hairline)] flex items-center justify-between">
              <div>
                <div className="font-mono text-[10px] uppercase tracking-widest text-[var(--ink-muted)]">
                  INSPEÇÃO DE EVENTO
                </div>
                <h3 className="font-mono text-sm font-semibold text-[var(--ink-primary)]">
                  {eventDetail?.external_id || `#${selectedEventId}`}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedEventId(null)}
                aria-label="Fechar detalhes"
                className="p-1.5 border border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer"
              >
                <X size={15} />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {loadingDetail ? (
                <div className="py-10 flex items-center justify-center gap-2 font-mono text-xs text-[var(--ink-muted)]">
                  <Loader2 size={16} className="animate-spin" /> CARREGANDO PAYLOAD...
                </div>
              ) : eventDetail ? (
                <>
                  {retryStatus && (
                    <div
                      className="border p-3 text-xs font-mono flex items-center gap-2"
                      style={{
                        borderColor:
                          retryStatus.type === 'success'
                            ? 'var(--state-success)'
                            : 'var(--state-danger)',
                        color:
                          retryStatus.type === 'success'
                            ? 'var(--state-success)'
                            : 'var(--state-danger)',
                      }}
                    >
                      {retryStatus.type === 'success' ? (
                        <CheckCircle2 size={14} />
                      ) : (
                        <AlertCircle size={14} />
                      )}
                      <span>{retryStatus.message}</span>
                    </div>
                  )}

                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">
                      PAYLOAD JSON
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          copyPayload(JSON.stringify(eventDetail.payload ?? {}, null, 2))
                        }
                        className="px-2.5 py-1 border border-[var(--border-hairline)] font-mono text-[11px] uppercase inline-flex items-center gap-1 cursor-pointer"
                      >
                        {copied ? <Check size={12} /> : <Copy size={12} />}
                        <span>{copied ? 'Copiado' : 'Copiar'}</span>
                      </button>
                      <button
                        type="button"
                        disabled={retrying}
                        onClick={() => handleRetry(eventDetail.id)}
                        className="px-3 py-1 bg-[var(--bg-inverted)] text-[var(--ink-inverted)] disabled:opacity-50 font-mono text-[11px] uppercase inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        {retrying ? (
                          <Loader2 size={12} className="animate-spin" />
                        ) : (
                          <RotateCw size={12} />
                        )}
                        <span>Reprocessar</span>
                      </button>
                    </div>
                  </div>

                  <pre className="p-4 bg-[var(--bg-ground)] border border-[var(--border-hairline)] font-mono text-xs text-[var(--ink-primary)] overflow-x-auto max-h-64">
                    {JSON.stringify(eventDetail.payload ?? {}, null, 2)}
                  </pre>

                  {eventDetail.jobs && eventDetail.jobs.length > 0 && (
                    <div className="space-y-2">
                      <div className="font-mono text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">
                        DESPACHOS ({eventDetail.jobs.length})
                      </div>
                      <div className="border border-[var(--border-hairline)] divide-y divide-[var(--border-hairline)]">
                        {eventDetail.jobs.map((job) => (
                          <div
                            key={job.id}
                            className="p-3 flex items-start justify-between gap-3 font-mono text-xs"
                          >
                            <div>
                              <span
                                className="uppercase font-semibold"
                                style={{ color: statusColor(job.status) }}
                              >
                                {job.status}
                              </span>
                              {job.error_message && (
                                <p className="text-[var(--ink-secondary)] mt-1">
                                  {job.error_message}
                                </p>
                              )}
                            </div>
                            <span className="text-[11px] text-[var(--ink-muted)] tabular-nums">
                              #{String(job.id).slice(0, 8)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              ) : null}
            </div>
          </div>
        </div>
      )}

      <EventSimulatorModal
        project={simulatorOpen ? simulatorTarget : null}
        onClose={() => setSimulatorOpen(false)}
        onEventSent={() => fetchEvents(true)}
      />
    </div>
  );
}
