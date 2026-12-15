// src/components/events/EventSimulatorModal.tsx
import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { X, Send, RefreshCw, Loader2, CheckCircle2, AlertCircle, ShieldAlert } from 'lucide-react';
import { api } from '@/api/api';
import { getApiBaseUrl } from '@/config/env';
import { EVENT_PRESETS, generateExternalId, type EventPreset } from './eventPresets';

export interface SimulatorProject {
  id: string;
  name: string;
  api_key: string;
}

interface EventJobResult {
  id: string | number;
  status: string;
  error_message: string | null;
}

interface LiveEventStatus {
  id: string | number;
  status: string;
  jobs?: EventJobResult[];
}

interface SubmissionFeedback {
  kind: 'accepted' | 'duplicate' | 'error';
  code?: number;
  message: string;
}

interface EventSimulatorModalProps {
  project: SimulatorProject | null;
  onClose: () => void;
  onEventSent?: () => void;
  pollIntervalMs?: number;
}

function statusBorderColor(kind: SubmissionFeedback['kind']): string {
  if (kind === 'accepted') return 'var(--state-success)';
  if (kind === 'duplicate') return 'var(--state-warn)';
  return 'var(--state-danger)';
}

/**
 * Wrapper que garante estado limpo a cada abertura ou troca de projeto no simulador.
 */
export function EventSimulatorModal({ project, ...rest }: EventSimulatorModalProps) {
  if (!project) return null;
  return <EventSimulatorDialog key={project.id} project={project} {...rest} />;
}

interface EventSimulatorDialogProps {
  project: SimulatorProject;
  onClose: () => void;
  onEventSent?: () => void;
  pollIntervalMs?: number;
}

function EventSimulatorDialog({
  project,
  onClose,
  onEventSent,
  pollIntervalMs = 1200,
}: EventSimulatorDialogProps) {
  const [externalId, setExternalId] = useState(() => generateExternalId());
  const [eventType, setEventType] = useState(EVENT_PRESETS[0].eventType);
  const [payloadText, setPayloadText] = useState(() => JSON.stringify(EVENT_PRESETS[0].payload, null, 2));
  const [submitting, setSubmitting] = useState(false);
  const [polling, setPolling] = useState(false);
  const [feedback, setFeedback] = useState<SubmissionFeedback | null>(null);
  const [liveStatus, setLiveStatus] = useState<LiveEventStatus | null>(null);
  const runSeqRef = useRef(0);

  useEffect(() => {
    const seq = runSeqRef;
    return () => {
      seq.current += 1;
    };
  }, []);

  const applyPreset = (preset: EventPreset) => {
    setEventType(preset.eventType);
    setPayloadText(JSON.stringify(preset.payload, null, 2));
    setFeedback(null);
  };

  const pollUntilFinished = async (targetExternalId: string, targetType: string, runId: number) => {
    setPolling(true);
    for (let attempt = 0; attempt < 8; attempt += 1) {
      if (runSeqRef.current !== runId) return;
      try {
        const listRes = await api.get('/api/v1/events', { params: { event_type: targetType } });
        const rows = Array.isArray(listRes.data) ? listRes.data : listRes.data?.data || [];
        const match = rows.find((e: { external_id: string }) => e.external_id === targetExternalId);
        if (match) {
          const detailRes = await api.get(`/api/v1/events/${match.id}`);
          if (runSeqRef.current !== runId) return;
          setLiveStatus(detailRes.data);
          if (detailRes.data.status === 'SUCCESS' || detailRes.data.status === 'FAILED') {
            onEventSent?.();
            break;
          }
        }
      } catch {
        // Ignora erro transitório de polling sem abortar feedback do envio
      }
      if (attempt < 7 && pollIntervalMs > 0) {
        await new Promise((r) => setTimeout(r, pollIntervalMs));
      }
    }
    if (runSeqRef.current === runId) setPolling(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const runId = ++runSeqRef.current;
    setFeedback(null);

    let parsedPayload: unknown;
    try {
      parsedPayload = JSON.parse(payloadText);
    } catch {
      setFeedback({ kind: 'error', message: 'Payload JSON inválido. Verifique a sintaxe antes de enviar.' });
      return;
    }

    if (!parsedPayload || typeof parsedPayload !== 'object' || Array.isArray(parsedPayload)) {
      setFeedback({ kind: 'error', message: 'O payload precisa ser um objeto JSON válido (ex: {"data": {...}}).' });
      return;
    }

    setSubmitting(true);
    setLiveStatus(null);
    try {
      const url = `${getApiBaseUrl()}/api/v1/events`;
      const res = await axios.post(
        url,
        { event: { external_id: externalId.trim(), event_type: eventType.trim(), payload: parsedPayload } },
        { headers: { 'Content-Type': 'application/json', 'X-API-KEY': project.api_key } },
      );
      setFeedback({
        kind: 'accepted',
        code: res.status,
        message: res.data?.message || 'Evento aceito e enfileirado no Solid Queue.',
      });
      onEventSent?.();
      void pollUntilFinished(externalId.trim(), eventType.trim(), runId);
    } catch (err: unknown) {
      const axErr = err as { response?: { status?: number; data?: { message?: string; error?: string } }; message?: string };
      const status = axErr.response?.status;
      if (status === 409) {
        setFeedback({
          kind: 'duplicate',
          code: 409,
          message: axErr.response?.data?.message || 'Idempotência ativa: external_id já processado por este projeto.',
        });
      } else {
        setFeedback({
          kind: 'error',
          code: status,
          message: axErr.response?.data?.message || axErr.response?.data?.error || axErr.message || 'Falha ao enviar evento.',
        });
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Simulador de ingestão de eventos">
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--ink-primary)]">
        <div className="px-5 py-4 border-b border-[var(--border-hairline)] flex items-center justify-between">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-widest text-[var(--ink-muted)]">SIMULADOR DE INGESTÃO // X-API-KEY</div>
            <h3 className="text-sm font-semibold mt-0.5">{project.name}</h3>
          </div>
          <button type="button" onClick={onClose} aria-label="Fechar simulador" className="p-1.5 border border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer">
            <X size={15} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[10px] uppercase tracking-widest text-[var(--ink-muted)] mr-1">PRESETS:</span>
            {EVENT_PRESETS.map((preset) => (
              <button key={preset.id} type="button" onClick={() => applyPreset(preset)} className={`px-2.5 py-1 border font-mono text-[11px] uppercase cursor-pointer ${eventType === preset.eventType ? 'border-[var(--ink-primary)] bg-[var(--bg-elevated)] text-[var(--ink-primary)]' : 'border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]'}`}>
                {preset.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="sim-external-id" className="block font-mono text-[10px] uppercase tracking-widest text-[var(--ink-muted)] mb-1">EXTERNAL ID (IDEMPOTÊNCIA)</label>
              <div className="flex gap-1.5">
                <input id="sim-external-id" type="text" required value={externalId} onChange={(e) => setExternalId(e.target.value)} className="flex-1 min-w-0 bg-[var(--bg-ground)] border border-[var(--border-strong)] px-3 py-1.5 font-mono text-xs outline-none" />
                <button type="button" onClick={() => setExternalId(generateExternalId())} title="Gerar novo ID" className="px-2.5 border border-[var(--border-hairline)] hover:border-[var(--border-strong)] font-mono text-[10px] uppercase text-[var(--ink-secondary)] inline-flex items-center gap-1 cursor-pointer">
                  <RefreshCw size={12} /> Novo ID
                </button>
              </div>
            </div>
            <div>
              <label htmlFor="sim-event-type" className="block font-mono text-[10px] uppercase tracking-widest text-[var(--ink-muted)] mb-1">EVENT TYPE</label>
              <input id="sim-event-type" type="text" required value={eventType} onChange={(e) => setEventType(e.target.value)} className="w-full bg-[var(--bg-ground)] border border-[var(--border-strong)] px-3 py-1.5 font-mono text-xs outline-none" />
            </div>
          </div>

          <div>
            <label htmlFor="sim-payload" className="block font-mono text-[10px] uppercase tracking-widest text-[var(--ink-muted)] mb-1">PAYLOAD JSON</label>
            <textarea id="sim-payload" rows={7} value={payloadText} onChange={(e) => setPayloadText(e.target.value)} className="w-full bg-[var(--bg-ground)] border border-[var(--border-strong)] p-3 font-mono text-xs outline-none" />
          </div>

          {feedback && (
            <div className="border p-3 font-mono text-xs flex items-start gap-2.5" style={{ borderColor: statusBorderColor(feedback.kind), color: statusBorderColor(feedback.kind) }}>
              {feedback.kind === 'accepted' ? <CheckCircle2 size={15} className="mt-0.5 flex-shrink-0" /> : feedback.kind === 'duplicate' ? <ShieldAlert size={15} className="mt-0.5 flex-shrink-0" /> : <AlertCircle size={15} className="mt-0.5 flex-shrink-0" />}
              <div>
                <div className="font-semibold uppercase">{feedback.code ? `HTTP ${feedback.code} — ` : ''}{feedback.kind === 'accepted' ? 'ACEITO NA FILA' : feedback.kind === 'duplicate' ? 'IDEMPOTÊNCIA (DUPLICADO)' : 'ERRO DE ENVIO'}</div>
                <div className="text-[var(--ink-secondary)] mt-0.5">{feedback.message}</div>
              </div>
            </div>
          )}

          {(polling || liveStatus) && (
            <div className="border border-[var(--border-hairline)] bg-[var(--bg-ground)] p-3 space-y-2 font-mono text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[10px] uppercase tracking-widest text-[var(--ink-muted)]">STATUS NO WORKER</span>
                <span className="inline-flex items-center gap-1.5 font-semibold">{polling && <Loader2 size={12} className="animate-spin" />}{liveStatus?.status || 'PENDING'}</span>
              </div>
              {liveStatus?.jobs?.map((job) => (
                <div key={job.id} className="pt-2 border-t border-[var(--border-hairline)] text-[11px] text-[var(--ink-secondary)]">
                  <span className="uppercase font-semibold mr-2">{job.status}</span>{job.error_message || 'Despacho concluído.'}
                </div>
              ))}
            </div>
          )}

          <div className="pt-2 flex items-center justify-between gap-2 border-t border-[var(--border-hairline)]">
            <span className="font-mono text-[10px] text-[var(--ink-muted)]">Dica: dispare 2x com o mesmo ID para testar HTTP 409.</span>
            <button type="submit" disabled={submitting} className="px-4 py-2 bg-[var(--bg-inverted)] text-[var(--ink-inverted)] disabled:opacity-50 font-mono text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer">
              {submitting ? <Loader2 size={13} className="animate-spin" /> : <Send size={13} />}
              <span>{submitting ? 'Enviando...' : 'Disparar Evento'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
