import { useState, useEffect } from 'react';
import { api } from '@/api/api';
import { useAuthStore } from '@/store/authStore';
import { 
  RefreshCw, 
  ShieldAlert, 
  Loader2,
  Calendar,
  Layers
} from 'lucide-react';

interface AuditLog {
  id: number;
  action: string;
  details: string;
  event_id: number | null;
  created_at: string;
}

export function AuditLogs() {
  const { activeProjectId } = useAuthStore();
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Polling e Refresh
  const [refreshInterval, setRefreshInterval] = useState<number>(0);
  const [manualRefreshing, setManualRefreshing] = useState(false);

  const fetchLogs = async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const res = await api.get('/api/v1/audit_logs');
      setLogs(res.data);
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { error?: string } }; message?: string };
      setError(apiErr.response?.data?.error || apiErr.message || 'Falha ao carregar logs de auditoria.');
    } finally {
      setLoading(false);
      setManualRefreshing(false);
    }
  };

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
  }, [activeProjectId, refreshInterval]);

  const handleManualRefresh = () => {
    setManualRefreshing(true);
    fetchLogs();
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-200 dark:border-gray-800 pb-4">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2 text-slate-800 dark:text-gray-100">
            <ShieldAlert className="text-blue-600" size={24} /> Logs de Auditoria
          </h2>
          <p className="text-sm text-slate-400 dark:text-gray-500">
            Rastreabilidade completa de ações administrativas e alterações de estado de pipeline por tenant.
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

      {/* Linha do Tempo/Lista de Logs */}
      {loading && logs.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-slate-400 dark:text-gray-500 gap-2">
          <Loader2 size={32} className="animate-spin text-blue-600" />
          <span className="text-sm">Buscando histórico de auditoria...</span>
        </div>
      ) : error ? (
        <div className="p-4 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900 rounded-xl text-red-600 dark:text-red-400 text-sm">
          {error}
        </div>
      ) : logs.length === 0 ? (
        <div className="p-12 text-center bg-white dark:bg-gray-900 border border-slate-200 dark:border-gray-800 rounded-xl shadow-xs">
          <ShieldAlert className="mx-auto text-slate-300 dark:text-gray-700 mb-3" size={36} />
          <p className="text-slate-500 dark:text-gray-400 font-medium">Nenhum registro de auditoria disponível</p>
          <p className="text-xs text-slate-400 dark:text-gray-500 mt-1">Ações administrativas como logins e conexões criadas serão exibidas aqui.</p>
        </div>
      ) : (
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-slate-200 dark:border-gray-800 shadow-xs divide-y divide-slate-100 dark:divide-gray-800/50 overflow-hidden">
          {logs.map((log) => (
            <div key={log.id} className="p-4 hover:bg-slate-50/50 dark:hover:bg-gray-800/20 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1.5 max-w-3xl">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-bold bg-blue-50 dark:bg-blue-950/30 text-blue-700 dark:text-blue-400 border border-blue-200/55 dark:border-blue-900/30 px-2 py-0.5 rounded-md font-mono uppercase tracking-wider">
                    {log.action}
                  </span>
                  {log.event_id && (
                    <span className="text-[10px] bg-slate-100 dark:bg-gray-800 text-slate-500 dark:text-gray-400 px-1.5 py-0.5 rounded flex items-center gap-1 font-mono">
                      <Layers size={10} /> Event #{log.event_id}
                    </span>
                  )}
                </div>
                <p className="text-sm text-slate-700 dark:text-gray-300 font-medium leading-relaxed">
                  {log.details}
                </p>
              </div>

              <div className="text-xs text-slate-400 dark:text-gray-500 flex items-center gap-1.5 shrink-0 self-start md:self-center">
                <Calendar size={13} />
                <span>{new Date(log.created_at).toLocaleString('pt-BR')}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
