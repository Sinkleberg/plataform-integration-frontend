import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { AlertCircle, Check, CheckCircle2, Copy, Loader2, RotateCw, X } from 'lucide-react';
import { api } from '@/api/api';
import { eventStatusColor, type EventDetail } from '@/types/events';

interface EventDetailModalProps {
  eventId: number | string;
  isWritable: boolean;
  refreshInterval: number;
  onRetried: () => void;
  onClose: () => void;
}

export function EventDetailModal({
  eventId, isWritable, refreshInterval, onRetried, onClose,
}: EventDetailModalProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  const request = useRef(0);
  const retryInFlight = useRef(false);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [event, setEvent] = useState<EventDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [detailError, setDetailError] = useState(false);
  const [copyFeedback, setCopyFeedback] = useState<'copied' | 'error' | null>(null);
  const [retrying, setRetrying] = useState(false);
  const [retryStatus, setRetryStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const loadDetail = useCallback(async () => {
    const id = ++request.current;
    try {
      const res = await api.get(`/api/v1/events/${eventId}`);
      if (id !== request.current) return;
      setEvent(res.data);
      setDetailError(false);
    } catch {
      if (id === request.current) setDetailError(true);
    } finally {
      if (id === request.current) setLoading(false);
    }
  }, [eventId]);

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    const timer = setTimeout(() => void loadDetail(), 0);
    return () => {
      clearTimeout(timer);
      request.current += 1;
      clearTimeout(copyTimer.current);
      element?.close();
    };
  }, [loadDetail]);

  useEffect(() => {
    if (!refreshInterval) return;
    const timer = setInterval(() => {
      if (!retryInFlight.current) void loadDetail();
    }, refreshInterval * 1000);
    return () => clearInterval(timer);
  }, [loadDetail, refreshInterval]);

  const close = () => {
    dialog.current?.close();
    onClose();
  };

  const canRetry = isWritable && (event?.status === 'FAILED' || event?.status === 'DEAD_LETTER');
  const handleRetry = async () => {
    if (!canRetry || retryInFlight.current) return;
    retryInFlight.current = true;
    request.current += 1;
    setRetrying(true);
    setRetryStatus(null);
    try {
      const res = await api.post(`/api/v1/events/${eventId}/retry`);
      onRetried();
      if (!dialog.current?.open) return;
      setRetryStatus({ type: 'success', message: res.data?.message || 'Evento enfileirado para reprocessamento.' });
      setEvent((current) => current && { ...current, status: 'PENDING', retry_count: 0, dead_lettered_at: null });
      await loadDetail();
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { error?: string } }; message?: string };
      setRetryStatus({ type: 'error', message: apiErr.response?.data?.error || apiErr.message || 'Falha ao reprocessar evento.' });
    } finally {
      retryInFlight.current = false;
      setRetrying(false);
    }
  };

  const payload = JSON.stringify(event?.payload ?? {}, null, 2);
  const copyPayload = async () => {
    clearTimeout(copyTimer.current);
    try {
      await navigator.clipboard.writeText(payload);
      setCopyFeedback('copied');
    } catch {
      setCopyFeedback('error');
    }
    if (dialog.current?.open) copyTimer.current = setTimeout(() => setCopyFeedback(null), 2000);
  };

  return (
    <dialog
      ref={dialog}
      aria-labelledby={title}
      onCancel={(e) => { e.preventDefault(); close(); }}
      className="m-auto w-[92vw] max-w-2xl max-h-[85vh] overflow-y-auto border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--ink-primary)] backdrop:bg-black/75"
    >
      <div className="px-5 py-4 border-b border-[var(--border-hairline)] flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="font-mono text-[10px] uppercase tracking-widest text-[var(--ink-muted)]">
            Inspeção de evento
          </div>
          <h3 id={title} className="font-mono text-sm font-semibold wrap-break-word">{event?.external_id || `#${eventId}`}</h3>
        </div>
        <button
          type="button" onClick={close} aria-label="Fechar detalhes"
          className="p-1.5 border border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer"
        >
          <X size={15} />
        </button>
      </div>
      <div className="p-5 space-y-4">
        {loading && <div role="status" className="py-10 font-mono text-xs text-[var(--ink-secondary)]">Carregando detalhes…</div>}
        {detailError && <p role="alert" className="text-sm text-[var(--state-danger)]">Falha ao carregar os detalhes do evento.</p>}
        {retryStatus && (
          <div
            role={retryStatus.type === 'success' ? 'status' : 'alert'}
            className="border p-3 text-xs font-mono flex items-center gap-2"
            style={{ color: retryStatus.type === 'success' ? 'var(--state-success)' : 'var(--state-danger)' }}
          >
            {retryStatus.type === 'success' ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
            <span>{retryStatus.message}</span>
          </div>
        )}
        {event && (
          <>
            <dl className="flex flex-wrap gap-x-6 gap-y-3 px-3 py-2 border border-[var(--border-hairline)] text-xs">
              <div>
                <dt className="text-[var(--ink-secondary)]">Status</dt>
                <dd className="font-mono">{event.status}</dd>
              </div>
              {event.retry_count != null && (
                <div><dt className="text-[var(--ink-secondary)]">Novas tentativas</dt><dd className="font-mono">{event.retry_count}</dd></div>
              )}
              {event.dead_lettered_at && (
                <div>
                  <dt className="text-[var(--ink-secondary)]">Entrada na fila de falhas</dt>
                  <dd className="font-mono">
                    <time dateTime={event.dead_lettered_at}>{new Date(event.dead_lettered_at).toLocaleString('pt-BR')}</time>
                  </dd>
                </div>
              )}
            </dl>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--ink-secondary)]">Payload JSON</span>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={copyPayload} className="px-2.5 py-1 border border-[var(--border-hairline)] font-mono text-[11px] uppercase inline-flex items-center gap-1 cursor-pointer">
                  {copyFeedback === 'copied' ? <Check size={12} /> : <Copy size={12} />}
                  <span>{copyFeedback === 'copied' ? 'Copiado' : 'Copiar'}</span>
                </button>
                {canRetry && (
                  <button
                    type="button" disabled={retrying} onClick={handleRetry}
                    className="px-3 py-1 bg-[var(--bg-inverted)] text-[var(--ink-inverted)] disabled:opacity-50 font-mono text-[11px] uppercase inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {retrying ? <Loader2 size={12} className="animate-spin" /> : <RotateCw size={12} />}
                    <span>Reprocessar</span>
                  </button>
                )}
              </div>
            </div>
            {copyFeedback === 'error' && <p role="alert" className="text-xs">Falha ao copiar o payload.</p>}
            <pre className="p-4 bg-[var(--bg-ground)] border border-[var(--border-hairline)] font-mono text-xs overflow-x-auto max-h-64">{payload}</pre>
            {event.jobs && event.jobs.length > 0 && (
              <div className="space-y-2">
                <div className="font-mono text-[11px] uppercase tracking-wider text-[var(--ink-secondary)]">Despachos ({event.jobs.length})</div>
                <div className="border border-[var(--border-hairline)] divide-y divide-[var(--border-hairline)]">
                  {event.jobs.map((job) => (
                    <div key={job.id} className="p-3 flex items-start justify-between gap-3 font-mono text-xs">
                      <div className="min-w-0">
                        <span className="uppercase font-semibold" style={{ color: eventStatusColor(job.status) }}>{job.status}</span>
                        {job.error_message && <p className="text-[var(--ink-secondary)] mt-1 wrap-break-word">{job.error_message}</p>}
                      </div>
                      <span className="text-[11px] text-[var(--ink-muted)] tabular-nums">#{String(job.id).slice(0, 8)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </dialog>
  );
}