import { useState, useEffect, useCallback } from 'react';
import { api } from '@/api/api';
import { useAuthStore } from '@/store/authStore';
import { 
  RefreshCw, 
  Activity, 
  Layers, 
  Zap, 
  TrendingUp, 
  Radio, 
  Loader2 
} from 'lucide-react';

interface EventDetail {
  id: number;
  external_id: string;
  event_type: string;
  status: string;
  project_id: number;
  created_at: string;
}

interface Job {
  id: number;
  status: string;
  event_id: number;
  created_at: string;
}

export function Dashboard() {
  const { activeProjectId } = useAuthStore();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Dados consolidados
  const [events, setEvents] = useState<EventDetail[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [integrationsCount, setIntegrationsCount] = useState(0);

  const fetchDashboardData = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      // 1. Busca eventos
      const resEvents = await api.get('/api/v1/events');
      const eventsList = Array.isArray(resEvents.data) ? resEvents.data : (resEvents.data?.data || []);
      const filteredEvents = eventsList.filter((e: { project_id: string | number }) => String(e.project_id) === String(activeProjectId));
      setEvents(filteredEvents);

      // 2. Busca integrations
      const resInts = await api.get('/api/v1/integrations');
      const intsList = Array.isArray(resInts.data) ? resInts.data : (resInts.data?.data || []);
      const filteredInts = intsList.filter((i: { project_id: string | number }) => String(i.project_id) === String(activeProjectId));
      setIntegrationsCount(filteredInts.length);

      // 3. Busca jobs
      const resJobs = await api.get('/api/v1/jobs');
      const jobsList = Array.isArray(resJobs.data) ? resJobs.data : (resJobs.data?.data || []);
      setJobs(jobsList);
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { error?: string } }; message?: string };
      setError(apiErr.response?.data?.error || apiErr.message || 'Falha ao carregar métricas.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [activeProjectId]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    if (activeProjectId) {
      timer = setTimeout(() => {
        fetchDashboardData();
      }, 0);
    }
    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [activeProjectId, fetchDashboardData]);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchDashboardData(true);
  };

  // Cálculo de Métricas base
  const totalEvents = events.length;
  const successEvents = events.filter((e) => e.status === 'SUCCESS').length;
  const pendingEvents = events.filter((e) => e.status === 'PENDING').length;

  const successRate = totalEvents > 0 ? Math.round((successEvents / totalEvents) * 100) : 100;

  // Filtragem de jobs relativos a este projeto
  const projectEventIds = events.map((e) => e.id);
  const projectJobs = jobs.filter((j) => projectEventIds.includes(j.event_id));

  // Contagem de jobs pendentes
  const pendingJobsCount = projectJobs.filter((j) => j.status !== 'SUCCESS' && j.status !== 'FAILED').length;

  // Recentes (5 últimos)
  const recentEvents = events.slice(0, 5);
  const recentJobs = projectJobs.slice(0, 5);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-40 text-slate-400 dark:text-gray-500 gap-2">
        <Loader2 size={32} className="animate-spin text-blue-600" />
        <span className="text-sm">Carregando painel de métricas...</span>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Cabeçalho */}
      <div className="flex justify-between items-center border-b border-slate-200 dark:border-gray-800 pb-4">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2 text-slate-800 dark:text-gray-100">
            <TrendingUp className="text-blue-600" size={24} /> Dashboard & Métricas
          </h2>
          <p className="text-sm text-slate-400 dark:text-gray-500">
            Visão geral da saúde de transmissão e taxas de sucesso das suas conexões.
          </p>
        </div>

        <button
          onClick={handleRefresh}
          disabled={refreshing}
          className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white text-xs font-bold px-3 py-2 rounded-lg transition-colors cursor-pointer shadow-xs"
        >
          <RefreshCw size={13} className={refreshing ? 'animate-spin' : ''} />
          Sincronizar
        </button>
      </div>

      {error && (
        <div className="p-4 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900 rounded-xl text-red-600 dark:text-red-400 text-sm">
          {error}
        </div>
      )}

      {/* Grid de Cartões de Métricas */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        
        {/* Total Eventos */}
        <div className="p-5 bg-white dark:bg-gray-900 border border-slate-200 dark:border-gray-800 rounded-xl shadow-xs flex items-center gap-4">
          <div className="p-3 bg-blue-50 dark:bg-blue-950/30 text-blue-600 dark:text-blue-400 rounded-lg">
            <Layers size={22} />
          </div>
          <div>
            <span className="text-xs text-slate-400 dark:text-gray-500 font-medium block">Total de Eventos</span>
            <span className="text-2xl font-black text-slate-800 dark:text-white">{totalEvents}</span>
          </div>
        </div>

        {/* Taxa de Entregabilidade */}
        <div className="p-5 bg-white dark:bg-gray-900 border border-slate-200 dark:border-gray-800 rounded-xl shadow-xs flex items-center gap-4">
          <div className={`p-3 rounded-lg ${
            successRate >= 90 
              ? 'bg-green-50 dark:bg-green-950/30 text-green-600 dark:text-green-400' 
              : 'bg-amber-50 dark:bg-amber-950/30 text-amber-600 dark:text-amber-400'
          }`}>
            <Zap size={22} />
          </div>
          <div>
            <span className="text-xs text-slate-400 dark:text-gray-500 font-medium block">Sucesso do Pipeline</span>
            <span className="text-2xl font-black text-slate-800 dark:text-white">{successRate}%</span>
          </div>
        </div>

        {/* Jobs Pendentes */}
        <div className="p-5 bg-white dark:bg-gray-900 border border-slate-200 dark:border-gray-800 rounded-xl shadow-xs flex items-center gap-4">
          <div className="p-3 bg-amber-50 dark:bg-amber-950/30 text-amber-600 dark:text-amber-400 rounded-lg">
            <Activity size={22} />
          </div>
          <div>
            <span className="text-xs text-slate-400 dark:text-gray-500 font-medium block">Jobs na Fila (Aguardando)</span>
            <span className="text-2xl font-black text-slate-800 dark:text-white">{pendingJobsCount || pendingEvents}</span>
          </div>
        </div>

        {/* Conexões de Saída */}
        <div className="p-5 bg-white dark:bg-gray-900 border border-slate-200 dark:border-gray-800 rounded-xl shadow-xs flex items-center gap-4">
          <div className="p-3 bg-slate-50 dark:bg-gray-800 text-slate-600 dark:text-gray-300 rounded-lg">
            <Radio size={22} />
          </div>
          <div>
            <span className="text-xs text-slate-400 dark:text-gray-500 font-medium block">Conexões Configuradas</span>
            <span className="text-2xl font-black text-slate-800 dark:text-white">{integrationsCount}</span>
          </div>
        </div>
      </div>

      {/* Divisor Detalhado */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Recentes na Mesa de Eventos */}
        <div className="bg-white dark:bg-gray-900 border border-slate-200 dark:border-gray-800 rounded-xl shadow-xs p-5 space-y-4">
          <div className="flex justify-between items-center border-b border-slate-100 dark:border-gray-800 pb-2">
            <h3 className="font-bold text-sm text-slate-700 dark:text-gray-300">
              Eventos Recentes
            </h3>
            <span className="text-[10px] uppercase font-bold text-slate-400 dark:text-gray-500">Últimos 5</span>
          </div>

          {recentEvents.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-6">Nenhum evento registrado.</p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-gray-800/40">
              {recentEvents.map((e) => (
                <div key={e.id} className="py-2.5 flex justify-between items-center gap-3">
                  <div>
                    <span className="font-mono text-[11px] text-slate-400">#{e.id}</span>
                    <span className="font-semibold text-xs text-slate-700 dark:text-gray-200 ml-1.5">{e.external_id}</span>
                    <p className="text-[10px] text-slate-400 font-mono mt-0.5">{e.event_type}</p>
                  </div>
                  <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full uppercase ${
                    e.status === 'SUCCESS' ? 'bg-green-100 text-green-700 dark:bg-green-950/20 dark:text-green-400' : e.status === 'FAILED' ? 'bg-red-100 text-red-700 dark:bg-red-950/20 dark:text-red-400' : 'bg-amber-100 text-amber-700 dark:bg-amber-950/20 dark:text-amber-400'
                  }`}>
                    {e.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Fila de despachos recentes */}
        <div className="bg-white dark:bg-gray-900 border border-slate-200 dark:border-gray-800 rounded-xl shadow-xs p-5 space-y-4">
          <div className="flex justify-between items-center border-b border-slate-100 dark:border-gray-800 pb-2">
            <h3 className="font-bold text-sm text-slate-700 dark:text-gray-300">
              Logs da Fila de Despachos (Jobs)
            </h3>
            <span className="text-[10px] uppercase font-bold text-slate-400 dark:text-gray-500">Últimos 5</span>
          </div>

          {recentJobs.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-6">Nenhum despacho em processamento.</p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-gray-800/40">
              {recentJobs.map((j) => (
                <div key={j.id} className="py-2.5 flex justify-between items-center gap-3">
                  <div>
                    <span className="font-semibold text-xs text-slate-700 dark:text-gray-200">Job #{j.id}</span>
                    <span className="text-[10px] text-slate-400 ml-2">Evento #{j.event_id}</span>
                    <p className="text-[10px] text-slate-400 mt-0.5">{new Date(j.created_at).toLocaleTimeString('pt-BR')}</p>
                  </div>
                  <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full uppercase ${
                    j.status === 'SUCCESS' 
                      ? 'bg-green-100 text-green-700 dark:bg-green-950/20 dark:text-green-400' 
                      : j.status === 'FAILED'
                        ? 'bg-red-100 text-red-700 dark:bg-red-950/20 dark:text-red-400' 
                        : 'bg-amber-100 text-amber-700 dark:bg-amber-950/20 dark:text-amber-400'
                  }`}>
                    {j.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
