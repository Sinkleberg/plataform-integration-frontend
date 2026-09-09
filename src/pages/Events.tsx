import { useState, useEffect, useCallback } from 'react';
import { api } from '@/api/api';
import { useAuthStore } from '@/store/authStore';
import { 
  RefreshCw, 
  Activity, 
  CheckCircle2, 
  XCircle, 
  AlertCircle, 
  Copy, 
  Check, 
  Eye, 
  RotateCw, 
  Loader2 
} from 'lucide-react';

interface Job {
  id: number;
  status: string;
  error_message: string | null;
  created_at: string;
}

interface EventDetail {
  id: number;
  external_id: string;
  event_type: string;
  status: string;
  project_id: number;
  created_at: string;
  updated_at: string;
  payload?: unknown;
  jobs?: Job[];
}

export function Events() {
  const { activeProjectId } = useAuthStore();
  const [events, setEvents] = useState<EventDetail[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Filtros
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [typeFilter, setTypeFilter] = useState<string>('');

  // Polling e Refresh
  const [refreshInterval, setRefreshInterval] = useState<number>(0); // 0 = manual
  const [manualRefreshing, setManualRefreshing] = useState(false);

  // Modal de Detalhes
  const [selectedEventId, setSelectedEventId] = useState<number | null>(null);
  const [eventDetail, setEventDetail] = useState<EventDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [copied, setCopied] = useState(false);

  // Ações de Retry
  const [retrying, setRetrying] = useState(false);
  const [retryStatus, setRetryStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const fetchEvents = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const params: Record<string, string> = {};
      if (statusFilter) params.status = statusFilter;
      if (typeFilter) params.event_type = typeFilter;

      const res = await api.get('/api/v1/events', { params });
      // Trata envelopamento paginado { data: [...], meta: {...} } ou array direto
      const rawEvents = Array.isArray(res.data) ? res.data : (res.data?.data || []);
      const filtered = rawEvents.filter((e: EventDetail) => String(e.project_id) === String(activeProjectId));
      setEvents(filtered);
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { error?: string } }; message?: string };
      setError(apiErr.response?.data?.error || apiErr.message || 'Falha ao carregar eventos.');
    } finally {
      setLoading(false);
      setManualRefreshing(false);
    }
  }, [activeProjectId, statusFilter, typeFilter]);

  const fetchEventDetail = useCallback(async (id: number) => {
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

  const handleRetry = async (id: number) => {
    setRetrying(true);
    setRetryStatus(null);
    try {
      const res = await api.post(`/api/v1/events/${id}/retry`);
      setRetryStatus({ type: 'success', message: res.data.message });
      // Atualiza o detalhe e a listagem
      fetchEventDetail(id);
      fetchEvents(true);
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { error?: string } }; message?: string };
      setRetryStatus({ 
        type: 'error', 
        message: apiErr.response?.data?.error || apiErr.message || 'Falha ao reprocessar evento.' 
      });
    } finally {
      setRetrying(false);
    }
  };

  // Efeito de Polling / Auto Refresh
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchEvents();
    }, 0);

    let pollTimer: ReturnType<typeof setInterval> | undefined;
    if (refreshInterval > 0) {
      pollTimer = setInterval(() => {
        fetchEvents(true);
        if (selectedEventId) {
          fetchEventDetail(selectedEventId);
        }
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
    return () => {
      clearTimeout(timer);
    };
  }, [selectedEventId, fetchEventDetail]);

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleManualRefresh = () => {
    setManualRefreshing(true);
    fetchEvents();
    if (selectedEventId) {
      fetchEventDetail(selectedEventId);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-200 dark:border-gray-800 pb-4">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2 text-slate-800 dark:text-gray-100">
            <Activity className="text-blue-600" size={24} /> Mesa de Eventos
          </h2>
          <p className="text-sm text-slate-400 dark:text-gray-500">
            Monitore a recepção de webhooks e ingestion payloads em tempo real.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Configuração de Auto-refresh */}
          <div className="flex items-center gap-2 bg-white dark:bg-gray-900 border border-slate-200 dark:border-gray-800 rounded-lg px-2.5 py-1.5 shadow-xs">
            <span className="text-xs text-slate-400 dark:text-gray-500 font-medium">Atualizar:</span>
            <select
              value={refreshInterval}
              onChange={(e) => setRefreshInterval(Number(e.target.value))}
              className="text-xs bg-transparent text-slate-700 dark:text-gray-300 outline-none cursor-pointer border-none font-bold"
            >
              <option value={0}>Manual</option>
              <option value={10}>A cada 10s</option>
              <option value={30}>A cada 30s</option>
              <option value={60}>A cada 60s</option>
            </select>
          </div>

          <button
            onClick={handleManualRefresh}
            disabled={loading || manualRefreshing}
            className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white text-xs font-bold px-3 py-2 rounded-lg transition-colors cursor-pointer shadow-xs"
          >
            <RefreshCw size={13} className={manualRefreshing ? 'animate-spin' : ''} />
            Recarregar
          </button>
        </div>
      </div>

      {/* Filtros rápidos */}
      <div className="flex flex-wrap gap-3 bg-white dark:bg-gray-900 p-4 rounded-xl border border-slate-200 dark:border-gray-800/60 shadow-xs">
        <div className="flex flex-col gap-1 min-w-[150px]">
          <span className="text-[10px] uppercase font-bold text-slate-400 dark:text-gray-500 tracking-wider">Filtrar por Status</span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full bg-slate-50 dark:bg-gray-800 border border-slate-200 dark:border-gray-700 rounded-md p-1.5 text-xs outline-none focus:border-blue-500 text-slate-800 dark:text-gray-200"
          >
            <option value="">Todos</option>
            <option value="PENDING">PENDING (Pendente)</option>
            <option value="SUCCESS">SUCCESS (Sucesso)</option>
            <option value="FAILED">FAILED (Falha)</option>
          </select>
        </div>

        <div className="flex flex-col gap-1 min-w-[200px]">
          <span className="text-[10px] uppercase font-bold text-slate-400 dark:text-gray-500 tracking-wider">Filtrar por Tipo (event_type)</span>
          <input
            type="text"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            placeholder="ex: delivery_completed"
            className="w-full bg-slate-50 dark:bg-gray-800 border border-slate-200 dark:border-gray-700 rounded-md p-1.5 text-xs outline-none focus:border-blue-500 text-slate-800 dark:text-gray-200"
          />
        </div>
      </div>

      {/* Tabela de Eventos */}
      {loading && events.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-slate-400 dark:text-gray-500 gap-2">
          <Loader2 size={32} className="animate-spin text-blue-600" />
          <span className="text-sm">Buscando eventos da fila...</span>
        </div>
      ) : error ? (
        <div className="p-4 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900 rounded-xl text-red-600 dark:text-red-400 text-sm">
          {error}
        </div>
      ) : events.length === 0 ? (
        <div className="p-12 text-center bg-white dark:bg-gray-900 border border-slate-200 dark:border-gray-800 rounded-xl shadow-xs">
          <Activity className="mx-auto text-slate-300 dark:text-gray-700 mb-3" size={36} />
          <p className="text-slate-500 dark:text-gray-400 font-medium">Nenhum evento encontrado</p>
          <p className="text-xs text-slate-400 dark:text-gray-500 mt-1">Dispare payloads usando a API Key do projeto para ver dados aqui.</p>
        </div>
      ) : (
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-slate-200 dark:border-gray-800 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-gray-800/40 text-slate-500 dark:text-gray-400 text-[10px] uppercase font-bold tracking-wider border-b border-slate-200 dark:border-gray-800">
                  <th className="py-3 px-4">ID</th>
                  <th className="py-3 px-4">External ID</th>
                  <th className="py-3 px-4">Tipo (event_type)</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Data/Hora Ingestão</th>
                  <th className="py-3 px-4 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-gray-800/50 text-sm">
                {events.map((e) => (
                  <tr key={e.id} className="hover:bg-slate-50/50 dark:hover:bg-gray-800/20 transition-colors">
                    <td className="py-3.5 px-4 font-mono text-xs text-slate-400 dark:text-gray-500">#{e.id}</td>
                    <td className="py-3.5 px-4 font-semibold text-slate-800 dark:text-gray-200">{e.external_id}</td>
                    <td className="py-3.5 px-4 font-mono text-xs text-blue-600 dark:text-blue-400">{e.event_type}</td>
                    <td className="py-3.5 px-4">
                      <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                        e.status === 'SUCCESS' 
                          ? 'bg-green-50 dark:bg-green-950/20 text-green-700 dark:text-green-400 border border-green-200/55 dark:border-green-900/40' 
                          : e.status === 'FAILED'
                            ? 'bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 border border-red-200/55 dark:border-red-900/40'
                            : 'bg-amber-50 dark:bg-amber-950/20 text-amber-600 dark:text-amber-400 border border-amber-200/55 dark:border-amber-900/40'
                      }`}>
                        {e.status === 'SUCCESS' && <CheckCircle2 size={10} />}
                        {e.status === 'FAILED' && <XCircle size={10} />}
                        {e.status === 'PENDING' && <AlertCircle size={10} />}
                        {e.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-400 dark:text-gray-500">
                      {new Date(e.created_at).toLocaleString('pt-BR')}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => setSelectedEventId(e.id)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                      >
                        <Eye size={13} /> Detalhes
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal de Detalhes do Evento */}
      {selectedEventId && (
        <div className="fixed inset-0 bg-slate-900/60 dark:bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white dark:bg-gray-900 border border-slate-200 dark:border-gray-800 rounded-xl w-full max-w-3xl shadow-xl overflow-hidden my-8 max-h-[90vh] flex flex-col">
            
            {/* Cabeçalho */}
            <div className="p-5 border-b border-slate-200 dark:border-gray-800 flex justify-between items-center bg-slate-50 dark:bg-gray-900">
              <div>
                <h3 className="font-bold text-slate-900 dark:text-white text-base">
                  Detalhes do Evento #{selectedEventId}
                </h3>
                {eventDetail && (
                  <p className="text-xs text-slate-400 dark:text-gray-500 mt-0.5">
                    External ID: <span className="font-semibold text-slate-600 dark:text-gray-300">{eventDetail.external_id}</span>
                  </p>
                )}
              </div>
              <button
                onClick={() => setSelectedEventId(null)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer text-sm font-semibold p-1"
              >
                ✕ Fechar
              </button>
            </div>

            {/* Conteúdo com Scroll */}
            <div className="p-6 space-y-6 overflow-y-auto flex-1">
              {loadingDetail ? (
                <div className="flex justify-center items-center py-20">
                  <Loader2 className="animate-spin text-blue-600" size={24} />
                </div>
              ) : eventDetail ? (
                <>
                  {/* Status & Reprocessamento */}
                  <div className="flex justify-between items-center gap-4 bg-slate-50 dark:bg-gray-800/40 p-4 rounded-xl border border-slate-200 dark:border-gray-800">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 dark:text-gray-500 block mb-1">Status Atual</span>
                      <span className={`inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full uppercase ${
                        eventDetail.status === 'SUCCESS' 
                          ? 'bg-green-50 dark:bg-green-950/20 text-green-700 dark:text-green-400 border border-green-200/55 dark:border-green-900/40' 
                          : eventDetail.status === 'FAILED'
                            ? 'bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 border border-red-200/55 dark:border-red-900/40'
                            : 'bg-amber-50 dark:bg-amber-950/20 text-amber-600 dark:text-amber-400 border border-amber-200/55 dark:border-amber-900/40'
                      }`}>
                        {eventDetail.status}
                      </span>
                    </div>

                    {eventDetail.status === 'FAILED' && (
                      <button
                        onClick={() => handleRetry(eventDetail.id)}
                        disabled={retrying}
                        className="flex items-center gap-1.5 bg-red-600 hover:bg-red-500 disabled:opacity-60 text-white text-xs font-bold px-3 py-2 rounded-lg transition-colors cursor-pointer shadow-xs"
                      >
                        <RotateCw size={13} className={retrying ? 'animate-spin' : ''} />
                        Reprocessar Evento
                      </button>
                    )}
                  </div>

                  {/* Feedback do Retry */}
                  {retryStatus && (
                    <div className={`p-3 rounded-lg border text-xs flex items-center gap-2 ${
                      retryStatus.type === 'success'
                        ? 'bg-green-50 dark:bg-green-950/20 border-green-200 dark:border-green-900 text-green-700 dark:text-green-400'
                        : 'bg-red-50 dark:bg-red-950/20 border-red-200 dark:border-red-900 text-red-600 dark:text-red-400'
                    }`}>
                      {retryStatus.type === 'success' ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
                      {retryStatus.message}
                    </div>
                  )}

                  {/* Payload JSON Ingerido */}
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] uppercase font-bold text-slate-400 dark:text-gray-500 tracking-wider">Payload Ingerido (Origem)</span>
                      <button
                        onClick={() => copyToClipboard(JSON.stringify(eventDetail.payload, null, 2))}
                        className="flex items-center gap-1 text-[10px] text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                      >
                        {copied ? <Check size={11} /> : <Copy size={11} />}
                        {copied ? 'Copiado!' : 'Copiar JSON'}
                      </button>
                    </div>
                    <pre className="p-4 bg-slate-900 text-slate-100 rounded-lg overflow-x-auto text-xs font-mono max-h-60 border border-slate-800">
                      {JSON.stringify(eventDetail.payload, null, 2)}
                    </pre>
                  </div>

                  {/* Histórico de Despachos (Jobs) */}
                  <div className="space-y-3">
                    <span className="text-[10px] uppercase font-bold text-slate-400 dark:text-gray-500 tracking-wider block">Histórico de Despachos Associados</span>
                    {!eventDetail.jobs || eventDetail.jobs.length === 0 ? (
                      <p className="text-xs text-slate-400 dark:text-gray-500">Nenhum despacho (job) registrado para este evento.</p>
                    ) : (
                      <div className="border border-slate-200 dark:border-gray-800 rounded-lg overflow-hidden divide-y divide-slate-100 dark:divide-gray-800">
                        {eventDetail.jobs.map((job) => (
                          <div key={job.id} className="p-3 bg-slate-50/50 dark:bg-gray-900/40 text-xs">
                            <div className="flex justify-between items-center gap-4 flex-wrap mb-1">
                              <span className="font-semibold text-slate-700 dark:text-gray-300">Job #{job.id}</span>
                              <div className="flex items-center gap-2">
                                <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full uppercase ${
                                  job.status === 'SUCCESS' ? 'bg-green-100 text-green-800 dark:bg-green-950/40 dark:text-green-400' : 'bg-red-100 text-red-800 dark:bg-red-950/40 dark:text-red-400'
                                }`}>
                                  {job.status}
                                </span>
                                <span className="text-[10px] text-slate-400 dark:text-gray-500">
                                  {new Date(job.created_at).toLocaleString('pt-BR')}
                                </span>
                              </div>
                            </div>
                            {job.error_message && (
                              <pre className="mt-1.5 p-2 bg-red-50 dark:bg-red-950/10 border border-red-100 dark:border-red-950/40 rounded text-red-600 dark:text-red-400 overflow-x-auto whitespace-pre-wrap font-mono text-[10px] leading-relaxed">
                                {job.error_message}
                              </pre>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <p className="text-sm text-slate-400 text-center">Incapaz de carregar detalhes.</p>
              )}
            </div>

            {/* Rodapé */}
            <div className="p-4 border-t border-slate-200 dark:border-gray-800 bg-slate-50 dark:bg-gray-900 flex justify-end">
              <button
                onClick={() => setSelectedEventId(null)}
                className="bg-slate-200 hover:bg-slate-300 dark:bg-gray-800 dark:hover:bg-gray-700 text-slate-700 dark:text-white text-xs font-bold px-4 py-2 rounded-lg cursor-pointer transition-colors"
              >
                Voltar à Mesa
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
