// src/pages/McpTokens.tsx
import React, { useState, useEffect, useCallback } from 'react';
import { KeyRound, Plus, Loader2, AlertCircle, Trash2, Copy, Check, Shield } from 'lucide-react';
import { api } from '@/api/api';
import { useAuthStore } from '@/store/authStore';
import { getApiBaseUrl } from '@/config/env';
import { McpTokenCreatedBanner } from '@/components/mcp/McpTokenCreatedBanner';
import {
  MCP_SCOPE_OPTIONS,
  DEFAULT_MCP_SCOPES,
  buildMcpClientConfig,
  buildMcpCurlSnippet,
} from '@/components/mcp/mcpConfigSnippet';

export interface AgentTokenRecord {
  id: string;
  name: string;
  token_prefix: string;
  scopes: string[];
  active: boolean;
  expires_at: string | null;
  last_used_at: string | null;
  revoked_at: string | null;
  created_at: string;
  token?: string;
}

function tokenStatusBadge(token: AgentTokenRecord): { label: string; color: string } {
  if (token.revoked_at) return { label: 'REVOGADO', color: 'var(--state-danger)' };
  if (!token.active) return { label: 'EXPIRADO', color: 'var(--state-warn)' };
  return { label: 'ATIVO', color: 'var(--state-success)' };
}

/**
 * Painel de gerenciamento de tokens pessoais MCP (`pi_mcp_...`) para agentes IA.
 */
export function McpTokens() {
  const { user } = useAuthStore();
  const isTenantAdmin = user?.role === 'master_admin' || user?.role === 'admin_customer';
  const apiBase = getApiBaseUrl();

  const [tokens, setTokens] = useState<AgentTokenRecord[]>([]);
  const [loading, setLoading] = useState(isTenantAdmin);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [scopes, setScopes] = useState<string[]>(DEFAULT_MCP_SCOPES);
  const [expiresInDays, setExpiresInDays] = useState<string>('30');
  const [creating, setCreating] = useState(false);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [newlyCreated, setNewlyCreated] = useState<{ name: string; token: string } | null>(null);
  const [copiedRef, setCopiedRef] = useState(false);

  const loadTokens = useCallback(async () => {
    if (!isTenantAdmin) return;
    setLoading(true);
    try {
      const res = await api.get('/api/v1/agent_tokens');
      setTokens(Array.isArray(res.data) ? res.data : []);
      setError(null);
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { error?: string } } };
      setError(apiErr.response?.data?.error || 'Não foi possível carregar os tokens MCP.');
    } finally {
      setLoading(false);
    }
  }, [isTenantAdmin]);

  useEffect(() => {
    if (!isTenantAdmin) return;
    let active = true;
    api
      .get('/api/v1/agent_tokens')
      .then((res) => {
        if (!active) return;
        setTokens(Array.isArray(res.data) ? res.data : []);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        const apiErr = err as { response?: { data?: { error?: string } } };
        setError(apiErr.response?.data?.error || 'Não foi possível carregar os tokens MCP.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isTenantAdmin]);

  const toggleScope = (scopeValue: string) => {
    setScopes((prev) =>
      prev.includes(scopeValue) ? prev.filter((s) => s !== scopeValue) : [...prev, scopeValue],
    );
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || scopes.length === 0) return;
    setCreating(true);
    setError(null);
    try {
      const payload: Record<string, unknown> = { name: name.trim(), scopes };
      if (expiresInDays) payload.expires_in_days = Number(expiresInDays);
      const res = await api.post('/api/v1/agent_tokens', { agent_token: payload });
      const created: AgentTokenRecord = res.data;
      setTokens((prev) => [created, ...prev]);
      if (created.token) setNewlyCreated({ name: created.name, token: created.token });
      setName('');
      setScopes(DEFAULT_MCP_SCOPES);
      setShowForm(false);
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { error?: string; messages?: string[] } } };
      setError(apiErr.response?.data?.messages?.join(', ') || apiErr.response?.data?.error || 'Falha ao gerar token MCP.');
    } finally {
      setCreating(false);
    }
  };

  const handleRevoke = async (id: string) => {
    setRevokingId(id);
    setError(null);
    try {
      const res = await api.delete(`/api/v1/agent_tokens/${id}`);
      setTokens((prev) => prev.map((t) => (t.id === id ? { ...t, ...res.data, active: false } : t)));
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { error?: string } } };
      setError(apiErr.response?.data?.error || 'Falha ao revogar token.');
    } finally {
      setRevokingId(null);
    }
  };

  if (!isTenantAdmin) {
    return (
      <div className="max-w-4xl mx-auto border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8 text-center space-y-2">
        <Shield size={20} className="mx-auto text-[var(--ink-muted)]" />
        <div className="font-mono text-xs uppercase tracking-widest text-[var(--ink-muted)]">ACESSO RESTRITO</div>
        <p className="text-sm text-[var(--ink-secondary)]">
          Apenas administradores do tenant podem gerar ou revogar tokens para agentes IA (MCP).
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[var(--border-hairline)] pb-4">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold uppercase tracking-tight text-[var(--ink-primary)]">
            Agentes IA (MCP)
          </h2>
          <p className="text-xs text-[var(--ink-secondary)] mt-1">
            Conecte Claude, Cursor ou Antigravity via Streamable HTTP (<code className="font-mono">POST {apiBase}/api/v1/mcp</code>) com tokens escopados e trilha no AuditLog.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={loadTokens} className="px-3 py-2 border border-[var(--border-hairline)] hover:border-[var(--border-strong)] font-mono text-xs uppercase tracking-wider text-[var(--ink-secondary)] cursor-pointer">
            Atualizar
          </button>
          <button type="button" onClick={() => setShowForm((v) => !v)} className="px-4 py-2 bg-[var(--bg-inverted)] text-[var(--ink-inverted)] hover:opacity-90 font-mono text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer">
            <Plus size={14} />
            <span>Novo Token MCP</span>
          </button>
        </div>
      </div>

      {newlyCreated && (
        <McpTokenCreatedBanner tokenName={newlyCreated.name} rawToken={newlyCreated.token} apiBase={apiBase} onDismiss={() => setNewlyCreated(null)} />
      )}

      {showForm && (
        <form onSubmit={handleCreate} className="border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="mcp-token-name" className="block font-mono text-[10px] uppercase tracking-widest text-[var(--ink-muted)] mb-1">NOME DO AGENTE</label>
              <input id="mcp-token-name" type="text" required value={name} onChange={(e) => setName(e.target.value)} placeholder="ex: Claude Desktop — Ops" className="w-full bg-[var(--bg-ground)] border border-[var(--border-strong)] px-3 py-2 text-sm text-[var(--ink-primary)] outline-none" />
            </div>
            <div>
              <label htmlFor="mcp-token-expiry" className="block font-mono text-[10px] uppercase tracking-widest text-[var(--ink-muted)] mb-1">EXPIRAÇÃO</label>
              <select id="mcp-token-expiry" value={expiresInDays} onChange={(e) => setExpiresInDays(e.target.value)} className="w-full bg-[var(--bg-ground)] border border-[var(--border-strong)] px-3 py-2 font-mono text-xs text-[var(--ink-primary)] outline-none">
                <option value="">Sem expiração</option>
                <option value="7">7 dias</option>
                <option value="30">30 dias</option>
                <option value="90">90 dias</option>
                <option value="365">365 dias</option>
              </select>
            </div>
          </div>

          <div>
            <div className="font-mono text-[10px] uppercase tracking-widest text-[var(--ink-muted)] mb-2">ESCOPOS PERMITIDOS (LEAST PRIVILEGE)</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {MCP_SCOPE_OPTIONS.map((opt) => (
                <label key={opt.value} className="flex items-start gap-2.5 p-2.5 border border-[var(--border-hairline)] bg-[var(--bg-ground)] cursor-pointer hover:border-[var(--border-strong)]">
                  <input type="checkbox" checked={scopes.includes(opt.value)} onChange={() => toggleScope(opt.value)} className="mt-0.5" />
                  <div>
                    <div className="font-mono text-xs font-semibold text-[var(--ink-primary)]">{opt.label}</div>
                    <div className="text-[11px] text-[var(--ink-secondary)]">{opt.description}</div>
                  </div>
                </label>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border-hairline)]">
            <button type="button" onClick={() => setShowForm(false)} className="px-3 py-2 border border-[var(--border-hairline)] font-mono text-xs uppercase text-[var(--ink-secondary)] cursor-pointer">
              Cancelar
            </button>
            <button type="submit" disabled={creating || scopes.length === 0} className="px-4 py-2 bg-[var(--bg-inverted)] text-[var(--ink-inverted)] disabled:opacity-50 font-mono text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer">
              {creating && <Loader2 size={13} className="animate-spin" />}
              <span>Gerar Token</span>
            </button>
          </div>
        </form>
      )}

      {error && (
        <div className="border border-[var(--state-danger)] bg-[var(--bg-surface)] p-4 text-xs text-[var(--state-danger)] flex items-center gap-2">
          <AlertCircle size={14} /><span>{error}</span>
        </div>
      )}

      {!loading && tokens.length === 0 && (
        <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8 text-center text-sm text-[var(--ink-secondary)]">
          Nenhum token MCP emitido. Crie o primeiro token para conectar um agente IA ao hub.
        </div>
      )}

      {!loading && tokens.length > 0 && (
        <div className="border border-[var(--border-hairline)] divide-y divide-[var(--border-hairline)] bg-[var(--bg-surface)]">
          {tokens.map((tok) => {
            const badge = tokenStatusBadge(tok);
            return (
              <div key={tok.id} className="flex items-stretch">
                <div className="w-2 flex-shrink-0" style={{ backgroundColor: badge.color }} aria-hidden="true" />
                <div className="flex-1 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-2 min-w-0">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <KeyRound size={14} className="text-[var(--ink-muted)]" />
                      <h3 className="text-sm font-semibold text-[var(--ink-primary)]">{tok.name}</h3>
                      <span className="font-mono text-[10px] font-semibold px-2 py-0.5 border" style={{ borderColor: badge.color, color: badge.color }}>{badge.label}</span>
                      <code className="font-mono text-[11px] text-[var(--ink-muted)]">{tok.token_prefix}••••</code>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {tok.scopes.map((sc) => (
                        <span key={sc} className="font-mono text-[10px] px-2 py-0.5 border border-[var(--border-hairline)] bg-[var(--bg-ground)] text-[var(--ink-secondary)]">{sc}</span>
                      ))}
                    </div>
                    <div className="font-mono text-[11px] text-[var(--ink-muted)] flex flex-wrap gap-x-4 gap-y-1">
                      <span>Criado: {new Date(tok.created_at).toLocaleDateString('pt-BR')}</span>
                      <span>Último uso: {tok.last_used_at ? new Date(tok.last_used_at).toLocaleString('pt-BR') : 'Nunca usado'}</span>
                      {tok.expires_at && <span>Expira: {new Date(tok.expires_at).toLocaleDateString('pt-BR')}</span>}
                    </div>
                  </div>
                  {tok.active && (
                    <button type="button" disabled={revokingId === tok.id} onClick={() => handleRevoke(tok.id)} className="px-3 py-1.5 border border-[var(--state-danger)] text-[var(--state-danger)] hover:bg-[var(--bg-elevated)] font-mono text-[11px] uppercase inline-flex items-center gap-1.5 self-start sm:self-center cursor-pointer disabled:opacity-50">
                      {revokingId === tok.id ? <Loader2 size={12} className="animate-spin" /> : <Trash2 size={12} />}
                      <span>Revogar</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="font-mono text-[11px] uppercase tracking-widest text-[var(--ink-muted)]">CONEXÃO STREAMABLE HTTP (CLAUDE / CURSOR / ANTIGRAVITY)</div>
          <button type="button" onClick={() => { navigator.clipboard.writeText(buildMcpClientConfig(apiBase)); setCopiedRef(true); setTimeout(() => setCopiedRef(false), 2000); }} className="px-2.5 py-1 border border-[var(--border-hairline)] font-mono text-[10px] uppercase inline-flex items-center gap-1 text-[var(--ink-secondary)] cursor-pointer">
            {copiedRef ? <Check size={11} /> : <Copy size={11} />}<span>{copiedRef ? 'Copiado' : 'Copiar Exemplo'}</span>
          </button>
        </div>
        <pre className="p-3 bg-[var(--bg-ground)] border border-[var(--border-hairline)] font-mono text-[11px] text-[var(--ink-primary)] overflow-x-auto">{buildMcpClientConfig(apiBase)}</pre>
        <pre className="p-3 bg-[var(--bg-ground)] border border-[var(--border-hairline)] font-mono text-[11px] text-[var(--ink-secondary)] overflow-x-auto">{buildMcpCurlSnippet(apiBase)}</pre>
      </div>
    </div>
  );
}
