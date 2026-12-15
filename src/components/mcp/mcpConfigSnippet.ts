// src/components/mcp/mcpConfigSnippet.ts

export interface McpScopeOption {
  value: string;
  label: string;
  description: string;
}

/** Escopos disponíveis para tokens MCP de agentes IA. */
export const MCP_SCOPE_OPTIONS: McpScopeOption[] = [
  {
    value: 'events:read',
    label: 'events:read',
    description: 'Ler eventos e payloads',
  },
  {
    value: 'events:retry',
    label: 'events:retry',
    description: 'Reprocessar eventos FAILED',
  },
  {
    value: 'connectors:read',
    label: 'connectors:read',
    description: 'Listar catálogo e conectores',
  },
  {
    value: 'connectors:test',
    label: 'connectors:test',
    description: 'Executar handshake de conectores',
  },
];

export const DEFAULT_MCP_SCOPES = ['events:read', 'connectors:read'];

/**
 * Monta snippet JSON MCP Streamable HTTP para Claude Desktop, Cursor ou Antigravity.
 *
 * @param apiBaseUrl URL base da API do hub
 * @param rawToken Token bruto opcional para cópia única
 */
export function buildMcpClientConfig(apiBaseUrl: string, rawToken?: string): string {
  const endpoint = `${apiBaseUrl.replace(/\/$/, '')}/api/v1/mcp`;
  return JSON.stringify(
    {
      mcpServers: {
        'platform-integration': {
          url: endpoint,
          headers: {
            Authorization: `Bearer ${rawToken || 'pi_mcp_SEU_TOKEN_AQUI'}`,
          },
        },
      },
    },
    null,
    2,
  );
}

/**
 * Monta comando cURL JSON-RPC 2.0 para validação rápida de tools/list.
 *
 * @param apiBaseUrl URL base da API do hub
 * @param rawToken Token bruto opcional
 */
export function buildMcpCurlSnippet(apiBaseUrl: string, rawToken?: string): string {
  const endpoint = `${apiBaseUrl.replace(/\/$/, '')}/api/v1/mcp`;
  return `curl -X POST ${endpoint} \\\n  -H "Content-Type: application/json" \\\n  -H "Authorization: Bearer ${rawToken || 'pi_mcp_SEU_TOKEN_AQUI'}" \\\n  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'`;
}
