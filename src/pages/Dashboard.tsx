// src/pages/Dashboard.tsx
import { useState, useEffect, useCallback } from 'react';
import { RefreshCw, AlertCircle } from 'lucide-react';
import { api } from '@/api/api';
import { useAuthStore } from '@/store/authStore';
import { PulsarCanvas } from '@/components/PulsarCanvas';

interface EventDetail {
  id: number | string;
  external_id: string;
  event_type: string;
  status: string;
  project_id: number | string;
  created_at: string;
}

interface Job {
  id: number | string;
  status: string;
  event_id: number | string;
  created_at: string;
}

function statusDot(status: string): string {
  const s = status.toUpperCase();
  if (s === 'SUCCESS') return 'var(--state-success)';
  if (s === 'FAILED') return 'var(--state-danger)';
  return 'var(--state-warn)';
}

export function Dashboard() {
  const { activeProjectId } = useAuthStore();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [events, setEvents] = useState<EventDetail[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [integrationsCount, setIntegrationsCount] = useState(0);

  const fetchDashboardData = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      setError(null);
      try {
        const [resEvents, resInts, resJobs] = await Promise.all([
          api.get('/api/v1/events'),
          api.get('/api/v1/integrations'),
          api.get('/api/v1/jobs'),
        ]);

        const eventsList = Array.isArray(resEvents.data)
          ? resEvents.data
          : resEvents.data?.data || [];
        const filteredEvents = eventsList.filter(
          (e: { project_id: string | number }) => String(e.project_id) === String(activeProjectId),
        );
        setEvents(filteredEvents);

        const intsList = Array.isArray(resInts.data) ? resInts.data : resInts.data?.data || [];
        const filteredInts = intsList.filter(
          (i: { project_id: string | number }) => String(i.project_id) === String(activeProjectId),
        );
        setIntegrationsCount(filteredInts.length);

        const jobsList = Array.isArray(resJobs.data) ? resJobs.data : resJobs.data?.data || [];
        setJobs(jobsList);
      } catch (err: unknown) {
        const apiErr = err as { response?: { data?: { error?: string } }; message?: string };
        setError(apiErr.response?.data?.error || apiErr.message || 'Falha ao carregar métricas.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [activeProjectId],
  );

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

  const totalEvents = events.length;
  const successEvents = events.filter((e) => e.status.toUpperCase() === 'SUCCESS').length;
  const successRate = totalEvents > 0 ? Math.round((successEvents / totalEvents) * 100) : 100;

  const projectEventIds = new Set(events.map((e) => String(e.id)));
  const projectJobs = jobs.filter((j) => projectEventIds.has(String(j.event_id)));
  const pendingJobsCount = projectJobs.filter(
    (j) => j.status.toUpperCase() !== 'SUCCESS' && j.status.toUpperCase() !== 'FAILED',
  ).length;

  const recentEvents = events.slice(0, 5);
  const recentJobs = projectJobs.slice(0, 5);

  const isDark =
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark');

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto space-y-6 animate-pulse">
        <div className="h-10 w-64 bg-[var(--bg-elevated)]" />
        <div className="grid grid-cols-2 lg:grid-cols-4 border border-[var(--border-hairline)]">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 p-5 bg-[var(--bg-surface)] border-r border-[var(--border-hairline)]" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[var(--border-hairline)] pb-4">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold uppercase tracking-tight text-[var(--ink-primary)]">
            Dashboard & Métricas
          </h2>
          <p className="text-xs text-[var(--ink-secondary)] mt-1">
            Telemetria operacional do projeto ativo em posição fixa.
          </p>
        </div>

        <button
          type="button"
          onClick={handleRefresh}
          disabled={refreshing}
          className="px-4 py-2 bg-[var(--bg-inverted)] text-[var(--ink-inverted)] disabled:opacity-50 font-mono text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer self-start"
        >
          <RefreshCw size={13} className={refreshing ? 'animate-spin' : ''} />
          <span>Atualizar</span>
        </button>
      </div>

      {error && (
        <div className="border border-[var(--state-danger)] bg-[var(--bg-surface)] p-4 text-xs text-[var(--state-danger)] flex items-center gap-2">
          <AlertCircle size={14} />
          <span>{error}</span>
        </div>
      )}

      {/* Fixed-Position 4-Cell Telemetry Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-[var(--border-hairline)] divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-hairline)] bg-[var(--bg-surface)]">
        <div className="p-5">
          <div className="font-mono text-[10px] uppercase tracking-widest text-[var(--ink-muted)]">
            Total de Eventos
          </div>
          <div className="font-display text-4xl font-bold tabular-nums mt-2 text-[var(--ink-primary)]">
            {totalEvents}
          </div>
        </div>
        <div className="p-5">
          <div className="font-mono text-[10px] uppercase tracking-widest text-[var(--ink-muted)]">
            Taxa de Sucesso
          </div>
          <div
            className="font-display text-4xl font-bold tabular-nums mt-2"
            style={{ color: successRate >= 80 ? 'var(--state-success)' : 'var(--state-danger)' }}
          >
            {successRate}%
          </div>
        </div>
        <div className="p-5">
          <div className="font-mono text-[10px] uppercase tracking-widest text-[var(--ink-muted)]">
            Conexões Ativas
          </div>
          <div className="font-display text-4xl font-bold tabular-nums mt-2 text-[var(--ink-primary)]">
            {integrationsCount}
          </div>
        </div>
        <div className="p-5">
          <div className="font-mono text-[10px] uppercase tracking-widest text-[var(--ink-muted)]">
            Jobs Pendentes
          </div>
          <div className="font-display text-4xl font-bold tabular-nums mt-2 text-[var(--ink-primary)]">
            {pendingJobsCount}
          </div>
        </div>
      </div>

      {/* Compact Pulsar Strip */}
      <div className="border border-[var(--border-hairline)] bg-[var(--bg-ground)] p-4">
        <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-widest text-[var(--ink-muted)] mb-2">
          <span>PIPELINE WAVEFORM // SOLID QUEUE</span>
          <span className="tabular-nums">{projectJobs.length} DISPATCHES TRACKED</span>
        </div>
        <PulsarCanvas darkMode={isDark} compact />
      </div>

      {/* Recent Events & Recent Jobs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
          <div className="px-4 py-3 border-b border-[var(--border-hairline)] font-mono text-[11px] uppercase tracking-widest text-[var(--ink-secondary)]">
            EVENTOS RECENTES
          </div>
          {recentEvents.length === 0 ? (
            <div className="p-6 text-xs text-[var(--ink-muted)] font-mono">
              Nenhum evento recente.
            </div>
          ) : (
            <ul className="divide-y divide-[var(--border-hairline)]">
              {recentEvents.map((evt) => (
                <li
                  key={evt.id}
                  className="px-4 py-3 flex items-center justify-between gap-3 text-xs font-mono"
                >
                  <div className="min-w-0">
                    <div className="text-[var(--ink-primary)] truncate">{evt.external_id}</div>
                    <div className="text-[11px] text-[var(--ink-muted)]">{evt.event_type}</div>
                  </div>
                  <span className="inline-flex items-center gap-2 uppercase text-[11px] shrink-0">
                    <span
                      className="w-2 h-2 inline-block"
                      style={{ backgroundColor: statusDot(evt.status) }}
                    />
                    <span>{evt.status}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
          <div className="px-4 py-3 border-b border-[var(--border-hairline)] font-mono text-[11px] uppercase tracking-widest text-[var(--ink-secondary)]">
            DESPACHOS RECENTES
          </div>
          {recentJobs.length === 0 ? (
            <div className="p-6 text-xs text-[var(--ink-muted)] font-mono">
              Nenhum job registrado para este projeto.
            </div>
          ) : (
            <ul className="divide-y divide-[var(--border-hairline)]">
              {recentJobs.map((job) => (
                <li
                  key={job.id}
                  className="px-4 py-3 flex items-center justify-between gap-3 text-xs font-mono"
                >
                  <div className="min-w-0">
                    <div className="text-[var(--ink-primary)] tabular-nums">Job #{job.id}</div>
                    <div className="text-[11px] text-[var(--ink-muted)] tabular-nums">
                      {new Date(job.created_at).toLocaleString('pt-BR')}
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-2 uppercase text-[11px] shrink-0">
                    <span
                      className="w-2 h-2 inline-block"
                      style={{ backgroundColor: statusDot(job.status) }}
                    />
                    <span>{job.status}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
