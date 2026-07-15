import { useState, useEffect, useCallback } from 'react';
import { api } from '@/api/api';
import { useAuthStore } from '@/store/authStore';
import { 
  RefreshCw, 
  ListOrdered, 
  CheckCircle2, 
  XCircle, 
  AlertCircle, 
  Loader2,
  FileText
} from 'lucide-react';

interface Job {
  id: number;
  status: string;
  error_message: string | null;
  event_id: number;
  created_at: string;
  updated_at: string;
}

export function Jobs() {
  const { activeProjectId } = useAuthStore();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Filtros
  const [statusFilter, setStatusFilter] = useState<string>('');

  // Polling e Refresh
  const [refreshInterval, setRefreshInterval] = useState<number>(0);
  const [manualRefreshing, setManualRefreshing] = useState(false);

  // Modal para exibir erro do Job
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);

  const fetchJobs = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const params: Record<string, string> = {};
      if (statusFilter) params.status = statusFilter;

      const res = await api.get('/api/v1/jobs', { params });
      setJobs(res.data);
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { error?: string } }; message?: string };
      setError(apiErr.response?.data?.error || apiErr.message || 'Falha ao carregar fila de despachos.');
    } finally {
      setLoading(false);
      setManualRefreshing(false);
    }
  }, [statusFilter]);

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
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-200 dark:border-gray-800 pb-4">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2 text-slate-800 dark:text-gray-100">
            <ListOrdered className="text-blue-600" size={24} /> Fila de Despachos (Jobs)
          </h2>
          <p className="text-sm text-slate-400 dark:text-gray-500">
            Acompanhe o estado de execução dos despachos e logs de erros de integrações externas.
          </p>
        </div>

        <div className="flex items-center gap-3">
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

      {/* Filtros */}
      <div className="flex flex-wrap gap-3 bg-white dark:bg-gray-900 p-4 rounded-xl border border-slate-200 dark:border-gray-800/60 shadow-xs">
        <div className="flex flex-col gap-1 min-w-[150px]">
          <span className="text-[10px] uppercase font-bold text-slate-400 dark:text-gray-500 tracking-wider">Filtrar por Status</span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full bg-slate-50 dark:bg-gray-800 border border-slate-200 dark:border-gray-700 rounded-md p-1.5 text-xs outline-none focus:border-blue-500 text-slate-800 dark:text-gray-200"
          >
            <option value="">Todos</option>
            <option value="SUCCESS">SUCCESS (Sucesso)</option>
            <option value="FAILED">FAILED (Falhou)</option>
          </select>
        </div>
      </div>

      {/* Tabela de Jobs */}
      {loading && jobs.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-slate-400 dark:text-gray-500 gap-2">
          <Loader2 size={32} className="animate-spin text-blue-600" />
          <span className="text-sm">Buscando fila de despachos...</span>
        </div>
      ) : error ? (
        <div className="p-4 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900 rounded-xl text-red-600 dark:text-red-400 text-sm">
          {error}
        </div>
      ) : jobs.length === 0 ? (
        <div className="p-12 text-center bg-white dark:bg-gray-900 border border-slate-200 dark:border-gray-800 rounded-xl shadow-xs">
          <ListOrdered className="mx-auto text-slate-300 dark:text-gray-700 mb-3" size={36} />
          <p className="text-slate-500 dark:text-gray-400 font-medium">Nenhum job de despacho encontrado</p>
          <p className="text-xs text-slate-400 dark:text-gray-500 mt-1">Os jobs aparecem após o recebimento de eventos elegíveis para despacho.</p>
        </div>
      ) : (
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-slate-200 dark:border-gray-800 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-gray-800/40 text-slate-500 dark:text-gray-400 text-[10px] uppercase font-bold tracking-wider border-b border-slate-200 dark:border-gray-800">
                  <th className="py-3 px-4">Job ID</th>
                  <th className="py-3 px-4">Event ID</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Mensagem de Erro</th>
                  <th className="py-3 px-4">Data/Hora Execução</th>
                  <th className="py-3 px-4 text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-gray-800/50 text-sm">
                {jobs.map((j) => (
                  <tr key={j.id} className="hover:bg-slate-50/50 dark:hover:bg-gray-800/20 transition-colors">
                    <td className="py-3.5 px-4 font-mono text-xs text-slate-400 dark:text-gray-500">#{j.id}</td>
                    <td className="py-3.5 px-4 font-mono text-xs text-blue-600 dark:text-blue-400">Event #{j.event_id}</td>
                    <td className="py-3.5 px-4">
                      <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                        j.status === 'SUCCESS' 
                          ? 'bg-green-50 dark:bg-green-950/20 text-green-700 dark:text-green-400 border border-green-200/55 dark:border-green-900/40' 
                          : j.status === 'FAILED'
                            ? 'bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 border border-red-200/55 dark:border-red-900/40'
                            : 'bg-amber-50 dark:bg-amber-950/20 text-amber-600 dark:text-amber-400 border border-amber-200/55 dark:border-amber-900/40'
                      }`}>
                        {j.status === 'SUCCESS' && <CheckCircle2 size={10} />}
                        {j.status === 'FAILED' && <XCircle size={10} />}
                        {j.status !== 'SUCCESS' && j.status !== 'FAILED' && <AlertCircle size={10} />}
                        {j.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 max-w-xs truncate text-xs text-slate-500 dark:text-gray-400 font-mono">
                      {j.error_message || <span className="text-slate-300 dark:text-gray-700">-</span>}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-400 dark:text-gray-500">
                      {new Date(j.created_at).toLocaleString('pt-BR')}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      {j.error_message ? (
                        <button
                          onClick={() => setSelectedJob(j)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                        >
                          <FileText size={13} /> Ver Erro
                        </button>
                      ) : (
                        <span className="text-xs text-slate-300 dark:text-gray-700">-</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal de Detalhe de Erro do Job */}
      {selectedJob && (
        <div className="fixed inset-0 bg-slate-900/60 dark:bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-900 border border-slate-200 dark:border-gray-800 rounded-xl w-full max-w-xl shadow-xl overflow-hidden flex flex-col">
            <div className="p-5 border-b border-slate-200 dark:border-gray-800 flex justify-between items-center bg-slate-50 dark:bg-gray-900">
              <h3 className="font-bold text-slate-900 dark:text-white text-base">
                Detalhes de Falha do Job #{selectedJob.id}
              </h3>
              <button
                onClick={() => setSelectedJob(null)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer text-sm font-semibold p-1"
              >
                ✕ Fechar
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 dark:text-gray-500 block mb-1">Evento Relacionado</span>
                <span className="font-mono text-xs text-blue-600 dark:text-blue-400">Event #{selectedJob.event_id}</span>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 dark:text-gray-500 block mb-1">Data de Ocorrência</span>
                <span className="text-xs text-slate-600 dark:text-gray-300">{new Date(selectedJob.created_at).toLocaleString('pt-BR')}</span>
              </div>
              <div className="space-y-1">
                <span className="text-[10px] uppercase font-bold text-slate-400 dark:text-gray-500 block">Mensagem Detalhada da Exceção</span>
                <pre className="p-4 bg-red-50 dark:bg-red-950/10 border border-red-100 dark:border-red-950/30 rounded-lg text-red-600 dark:text-red-400 text-xs font-mono overflow-x-auto whitespace-pre-wrap leading-relaxed">
                  {selectedJob.error_message}
                </pre>
              </div>
            </div>
            <div className="p-4 border-t border-slate-200 dark:border-gray-800 bg-slate-50 dark:bg-gray-900 flex justify-end">
              <button
                onClick={() => setSelectedJob(null)}
                className="bg-slate-200 hover:bg-slate-300 dark:bg-gray-800 dark:hover:bg-gray-700 text-slate-700 dark:text-white text-xs font-bold px-4 py-2 rounded-lg cursor-pointer transition-colors"
              >
                Voltar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
