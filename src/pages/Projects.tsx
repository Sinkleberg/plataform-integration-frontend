// src/pages/Projects.tsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  Eye,
  EyeOff,
  Copy,
  CheckCircle2,
  FolderPlus,
  Loader2,
  AlertCircle,
  Terminal,
  Send,
} from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { api } from '@/api/api';
import { getApiBaseUrl } from '@/config/env';
import { EventSimulatorModal } from '@/components/events/EventSimulatorModal';

interface Project {
  id: string;
  name: string;
  api_key: string;
}

export function Projects() {
  const { activeProjectId, setActiveProject, user } = useAuthStore();
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [revealedId, setRevealedId] = useState<string | null>(null);
  const [curlProjectId, setCurlProjectId] = useState<string | null>(null);
  const [simulatorProject, setSimulatorProject] = useState<Project | null>(null);

  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [showNewForm, setShowNewForm] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [creating, setCreating] = useState(false);

  const isWritable = user?.role === 'master_admin' || user?.role === 'admin_customer';
  const apiBase = getApiBaseUrl();

  const reloadProjects = useCallback(async () => {
    try {
      const res = await api.get('/api/v1/projects');
      setProjects(Array.isArray(res.data) ? res.data : []);
      setError(null);
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { error?: string } } };
      setError(apiErr.response?.data?.error || 'Não foi possível carregar os projetos.');
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function loadInitial() {
      try {
        const res = await api.get('/api/v1/projects');
        if (!active) return;
        setProjects(Array.isArray(res.data) ? res.data : []);
        setError(null);
      } catch (err: unknown) {
        if (!active) return;
        const apiErr = err as { response?: { data?: { error?: string } } };
        setError(apiErr.response?.data?.error || 'Não foi possível carregar os projetos.');
      } finally {
        if (active) setLoading(false);
      }
    }
    loadInitial();
    return () => {
      active = false;
    };
  }, []);

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjectName.trim()) return;
    setCreating(true);
    try {
      const res = await api.post('/api/v1/projects', { project: { name: newProjectName } });
      setProjects((prev) => [...prev, res.data]);
      setNewProjectName('');
      setShowNewForm(false);
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { error?: string } } };
      setError(apiErr.response?.data?.error || 'Falha ao criar projeto.');
    } finally {
      setCreating(false);
    }
  };

  const handleCopy = (key: string, id: string) => {
    navigator.clipboard.writeText(key);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[var(--border-hairline)] pb-4">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold uppercase tracking-tight text-[var(--ink-primary)]">
            Projetos de Ingestão
          </h2>
          <p className="text-xs text-[var(--ink-secondary)] mt-1">
            Selecione o escopo ativo para gerenciar conectores, mapeamentos JSONB e observabilidade.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={reloadProjects}
            className="px-3 py-2 border border-[var(--border-hairline)] hover:border-[var(--border-strong)] font-mono text-xs uppercase tracking-wider text-[var(--ink-secondary)] cursor-pointer"
          >
            Atualizar
          </button>
          {isWritable && (
            <button
              type="button"
              onClick={() => setShowNewForm((v) => !v)}
              className="px-4 py-2 bg-[var(--bg-inverted)] text-[var(--ink-inverted)] hover:opacity-90 font-mono text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer"
            >
              <FolderPlus size={14} />
              <span>Novo Projeto</span>
            </button>
          )}
        </div>
      </div>

      {showNewForm && (
        <form
          onSubmit={handleCreateProject}
          className="border border-[var(--border-strong)] bg-[var(--bg-surface)] p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center"
        >
          <input
            type="text"
            required
            value={newProjectName}
            onChange={(e) => setNewProjectName(e.target.value)}
            placeholder="Nome do novo projeto (ex: Checkout Events)"
            className="flex-1 bg-[var(--bg-ground)] border border-[var(--border-strong)] px-3 py-2 text-sm text-[var(--ink-primary)] outline-none focus:border-[var(--ink-primary)]"
          />
          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={creating}
              className="px-4 py-2 bg-[var(--bg-inverted)] text-[var(--ink-inverted)] font-mono text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {creating && <Loader2 size={13} className="animate-spin" />}
              <span>Criar</span>
            </button>
            <button
              type="button"
              onClick={() => setShowNewForm(false)}
              className="px-3 py-2 border border-[var(--border-hairline)] font-mono text-xs uppercase text-[var(--ink-secondary)] cursor-pointer"
            >
              Cancelar
            </button>
          </div>
        </form>
      )}

      {loading && (
        <div className="border border-[var(--border-hairline)] divide-y divide-[var(--border-hairline)] bg-[var(--bg-surface)]">
          {[1, 2].map((i) => (
            <div key={i} className="p-5 animate-pulse space-y-3">
              <div className="h-4 w-48 bg-[var(--bg-elevated)]" />
              <div className="h-10 w-full bg-[var(--bg-elevated)]" />
            </div>
          ))}
        </div>
      )}

      {error && (
        <div className="border border-[var(--state-danger)] bg-[var(--bg-surface)] p-4 text-xs text-[var(--state-danger)] flex items-center gap-2">
          <AlertCircle size={14} />
          <span>{error}</span>
        </div>
      )}

      {!loading && !error && projects.length === 0 && (
        <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8 text-center text-sm text-[var(--ink-secondary)]">
          Nenhum projeto encontrado. Crie o primeiro projeto para gerar uma chave <code className="font-mono">X-API-KEY</code>.
        </div>
      )}

      {!loading && projects.length > 0 && (
        <div className="border border-[var(--border-hairline)] divide-y divide-[var(--border-hairline)] bg-[var(--bg-surface)]">
          {projects.map((proj) => {
            const isSelected = activeProjectId === proj.id;
            const isRevealed = revealedId === proj.id;
            const isCopied = copiedId === proj.id;
            const showCurl = curlProjectId === proj.id;

            return (
              <div key={proj.id} className="flex items-stretch">
                <div
                  className="w-2 flex-shrink-0"
                  style={{
                    backgroundColor: isSelected ? 'var(--state-success)' : 'var(--border-hairline)',
                  }}
                  aria-hidden="true"
                />
                <div className="flex-1 p-5 space-y-4 min-w-0">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="text-base font-semibold text-[var(--ink-primary)] truncate">
                        {proj.name}
                      </h3>
                      <div className="font-mono text-[11px] text-[var(--ink-muted)] truncate mt-0.5">
                        UUID: {proj.id}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {isWritable && (
                        <>
                          <button
                            type="button"
                            onClick={() => setSimulatorProject(proj)}
                            className="px-3 py-1.5 border border-[var(--border-strong)] hover:bg-[var(--bg-elevated)] font-mono text-[11px] uppercase tracking-wider text-[var(--ink-primary)] inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Send size={12} />
                            <span>Simular Evento</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setCurlProjectId(showCurl ? null : proj.id)}
                            className="px-3 py-1.5 border border-[var(--border-hairline)] hover:border-[var(--border-strong)] font-mono text-[11px] uppercase tracking-wider text-[var(--ink-secondary)] inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Terminal size={12} />
                            <span>cURL</span>
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => setActiveProject(proj.id)}
                        className={`px-3.5 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-[var(--state-success)] text-[#0D0E10]'
                            : 'border border-[var(--border-strong)] text-[var(--ink-primary)] hover:bg-[var(--bg-elevated)]'
                        }`}
                      >
                        {isSelected ? 'Escopo Ativo' : 'Ativar Projeto'}
                      </button>
                    </div>
                  </div>

                  {/* X-API-KEY Box */}
                  <div className="border border-[var(--border-hairline)] bg-[var(--bg-ground)] px-3.5 py-2.5 flex items-center justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <div className="font-mono text-[10px] uppercase tracking-widest text-[var(--ink-muted)]">
                        X-API-KEY (INGESTÃO)
                      </div>
                      {isWritable ? (
                        <div className="font-mono text-xs text-[var(--ink-primary)] truncate mt-0.5 select-all">
                          {isRevealed ? proj.api_key : 'p_xxxx_••••••••••••••••••••••••••••••••'}
                        </div>
                      ) : (
                        <div className="font-mono text-xs text-[var(--ink-muted)] italic mt-0.5">
                          Apenas administradores podem visualizar ou copiar chaves de API.
                        </div>
                      )}
                    </div>

                    {isWritable && (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setRevealedId(isRevealed ? null : proj.id)}
                          aria-label={isRevealed ? 'Mascarar chave' : 'Exibir chave'}
                          className="p-2 border border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer"
                        >
                          {isRevealed ? <EyeOff size={14} /> : <Eye size={14} />}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCopy(proj.api_key, proj.id)}
                          aria-label="Copiar chave API"
                          className="p-2 border border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer"
                        >
                          {isCopied ? (
                            <CheckCircle2 size={14} style={{ color: 'var(--state-success)' }} />
                          ) : (
                            <Copy size={14} />
                          )}
                        </button>
                      </div>
                    )}
                  </div>

                  {showCurl && isWritable && (
                    <pre className="p-3 border border-[var(--border-hairline)] bg-[var(--bg-ground)] font-mono text-[11px] text-[var(--ink-primary)] overflow-x-auto">
                      {`curl -X POST ${apiBase}/api/v1/events \\
  -H "Content-Type: application/json" \\
  -H "X-API-KEY: ${isRevealed ? proj.api_key : '<SUA_API_KEY>'}" \\
  -d '{"event":{"external_id":"evt_demo_1","event_type":"order.paid","payload":{"data":{"id":"ORD-1","status":"paid","amount":19900,"customer":{"email":"dev@acme.dev"}}}}}'`}
                    </pre>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <EventSimulatorModal
        project={simulatorProject}
        onClose={() => setSimulatorProject(null)}
      />
    </div>
  );
}
