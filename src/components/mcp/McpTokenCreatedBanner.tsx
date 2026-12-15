// src/components/mcp/McpTokenCreatedBanner.tsx
import { useState } from 'react';
import { CheckCircle2, Copy, Check, KeyRound } from 'lucide-react';
import { buildMcpClientConfig } from './mcpConfigSnippet';

interface McpTokenCreatedBannerProps {
  tokenName: string;
  rawToken: string;
  apiBase: string;
  onDismiss: () => void;
}

/**
 * Banner de exibição única do segredo `pi_mcp_...` e JSON pronto para clientes MCP.
 */
export function McpTokenCreatedBanner({
  tokenName,
  rawToken,
  apiBase,
  onDismiss,
}: McpTokenCreatedBannerProps) {
  const [copiedField, setCopiedField] = useState<'token' | 'config' | null>(null);
  const configJson = buildMcpClientConfig(apiBase, rawToken);

  const copyValue = (text: string, field: 'token' | 'config') => {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  };

  return (
    <div
      className="border p-5 bg-[var(--bg-surface)] space-y-4"
      style={{ borderColor: 'var(--state-success)' }}
      role="status"
      aria-label="Token MCP emitido"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <CheckCircle2
            size={18}
            style={{ color: 'var(--state-success)' }}
            className="flex-shrink-0 mt-0.5"
          />
          <div>
            <div
              className="font-mono text-xs font-semibold uppercase tracking-wider"
              style={{ color: 'var(--state-success)' }}
            >
              TOKEN MCP EMITIDO — COPIE AGORA (EXIBIÇÃO ÚNICA)
            </div>
            <p className="text-xs text-[var(--ink-secondary)] mt-0.5">
              Agente <span className="font-semibold text-[var(--ink-primary)]">{tokenName}</span>.
              Por segurança, apenas o hash SHA-256 fica salvo no servidor.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          className="px-3 py-1.5 bg-[var(--bg-inverted)] text-[var(--ink-inverted)] font-mono text-[11px] font-semibold uppercase tracking-wider cursor-pointer self-start"
        >
          Entendi, já salvei
        </button>
      </div>

      <div className="border border-[var(--border-strong)] bg-[var(--bg-ground)] p-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <KeyRound size={14} className="text-[var(--ink-muted)] flex-shrink-0" />
          <code className="font-mono text-xs text-[var(--ink-primary)] truncate select-all">
            {rawToken}
          </code>
        </div>
        <button
          type="button"
          onClick={() => copyValue(rawToken, 'token')}
          className="px-3 py-1 border border-[var(--border-strong)] hover:bg-[var(--bg-elevated)] font-mono text-[11px] uppercase inline-flex items-center gap-1.5 flex-shrink-0 cursor-pointer"
        >
          {copiedField === 'token' ? <Check size={12} /> : <Copy size={12} />}
          <span>{copiedField === 'token' ? 'Copiado' : 'Copiar Token'}</span>
        </button>
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="font-mono text-[10px] uppercase tracking-widest text-[var(--ink-muted)]">
            CONFIGURAÇÃO CLAUDE / CURSOR / ANTIGRAVITY (MCP.JSON)
          </span>
          <button
            type="button"
            onClick={() => copyValue(configJson, 'config')}
            className="px-2.5 py-1 border border-[var(--border-hairline)] hover:border-[var(--border-strong)] font-mono text-[10px] uppercase inline-flex items-center gap-1 text-[var(--ink-secondary)] cursor-pointer"
          >
            {copiedField === 'config' ? <Check size={11} /> : <Copy size={11} />}
            <span>{copiedField === 'config' ? 'JSON Copiado' : 'Copiar JSON MCP'}</span>
          </button>
        </div>
        <pre className="p-3 border border-[var(--border-hairline)] bg-[var(--bg-ground)] font-mono text-[11px] text-[var(--ink-primary)] overflow-x-auto">
          {configJson}
        </pre>
      </div>
    </div>
  );
}
