// src/components/home/PlatformOverviewSection.tsx

interface ValueEntry {
  code: string;
  color: string;
  title: string;
  description: string;
}

interface PipelineStage {
  step: string;
  title: string;
  description: string;
}

const VALUE_LEDGER: ValueEntry[] = [
  {
    code: 'VAL-01',
    color: 'var(--hub-webhook)',
    title: 'Desacoplamento & Confiabilidade',
    description:
      'Ingestão assíncrona (202 Accepted) com idempotência por (project_id, external_id), fila persistente no Solid Queue e retentativas automáticas sem perda de eventos.',
  },
  {
    code: 'VAL-02',
    color: 'var(--hub-supabase)',
    title: 'Mapeamento Sem Redeploy',
    description:
      'Motor declarativo em JSONB (MappingEngine + DataTransformer) editável na interface para adaptar payloads a cada destino sem alterar código.',
  },
  {
    code: 'VAL-03',
    color: 'var(--hub-salesforce)',
    title: 'Segurança Multi-Tenant Nativa',
    description:
      'Isolamento por customer_id, credenciais criptografadas em repouso (AES-256-GCM), mascaramento de segredos na API e proteção Rack::Attack.',
  },
  {
    code: 'VAL-04',
    color: 'var(--hub-slack)',
    title: 'Zero Lock-in & SDK Extensível',
    description:
      'Sem custo por operação executada. Cada conector vive em 1 arquivo Ruby (BaseConnector) e gera automaticamente seu formulário dinâmico na UI.',
  },
];

const PIPELINE_STAGES: PipelineStage[] = [
  {
    step: '01 · INGESTÃO',
    title: 'Entrada Idempotente',
    description:
      'POST /api/v1/events autenticado com X-API-KEY e proteção contra duplicidade por projeto.',
  },
  {
    step: '02 · TRANSFORMAÇÃO',
    title: 'Normalização JSONB',
    description:
      'Extração de campos aninhados e normalização em JSONB configurada por conector de destino.',
  },
  {
    step: '03 · ORQUESTRAÇÃO',
    title: 'Despacho Solid Queue',
    description:
      'Execução assíncrona em workers com isolamento de falhas e retry independente por conector.',
  },
  {
    step: '04 · AUDITORIA',
    title: 'Rastreabilidade Total',
    description:
      'Histórico rastreável de payloads, status HTTP, latência de handshake e logs de operação.',
  },
];

/**
 * Seção de visão geral e proposta de valor exibida na página inicial antes do login.
 * Mantém o sistema visual industrial do catálogo (bordas de 1px, mono e índices numerados).
 */
export function PlatformOverviewSection() {
  return (
    <section
      id="overview"
      className="max-w-[1440px] w-full mx-auto px-4 sm:px-8 py-12 lg:py-16 border-b border-[var(--border-hairline)]"
    >
      {/* Bloco A: Assimetria 1 / 1.45 — Manifesto técnico e livro-razão de valor */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.45fr] gap-8 lg:gap-12 items-start">
        <div className="space-y-6">
          <div className="font-mono text-[11px] tracking-widest uppercase text-[var(--ink-muted)]">
            00 // OVERVIEW &amp; PROPOSTA DE VALOR
          </div>

          <h2 className="font-display font-bold text-3xl sm:text-5xl tracking-[-0.02em] leading-[1.0] uppercase text-[var(--ink-primary)]">
            CHEGA DE SCRIPTS FRÁGEIS E TAXA POR EVENTO
          </h2>

          <div className="space-y-4 text-sm sm:text-[15px] text-[var(--ink-secondary)] leading-relaxed max-w-[54ch]">
            <p>
              O Platform Integration centraliza ingestão de eventos, transformação declarativa de
              payloads e despacho multi-destino em um control plane multi-tenant open-source (MIT)
              sob sua própria infraestrutura.
            </p>
            <p>
              Substitua coleções de webhooks pontuais sem observabilidade e faturas variáveis de
              iPaaS por tarefa executada por uma arquitetura previsível em Rails 8, PostgreSQL JSONB
              e Solid Queue.
            </p>
          </div>

          <div className="border-t border-[var(--border-hairline)] pt-4 grid grid-cols-3 gap-4 font-mono">
            <div>
              <div className="text-sm font-semibold text-[var(--ink-primary)]">MIT</div>
              <div className="text-[11px] tracking-wider uppercase text-[var(--ink-muted)]">
                SELF-HOSTED
              </div>
            </div>
            <div>
              <div className="text-sm font-semibold text-[var(--ink-primary)]">AES-256</div>
              <div className="text-[11px] tracking-wider uppercase text-[var(--ink-muted)]">
                ENCRYPTION
              </div>
            </div>
            <div>
              <div className="text-sm font-semibold text-[var(--ink-primary)]">1 FILE</div>
              <div className="text-[11px] tracking-wider uppercase text-[var(--ink-muted)]">
                CONNECTOR SDK
              </div>
            </div>
          </div>
        </div>

        <div className="border border-[var(--border-hairline)] divide-y divide-[var(--border-hairline)] bg-[var(--bg-surface)]">
          {VALUE_LEDGER.map((item) => (
            <div key={item.code} className="flex items-stretch">
              <div className="w-1.5 flex-shrink-0" style={{ backgroundColor: item.color }} />
              <div className="flex-1 p-5 sm:px-6 sm:py-5 flex flex-col sm:flex-row sm:items-baseline gap-2 sm:gap-5">
                <span className="font-mono text-xs font-semibold tracking-widest uppercase text-[var(--ink-muted)] sm:w-16 flex-shrink-0">
                  {item.code}
                </span>
                <div className="space-y-1.5">
                  <h3 className="font-mono text-xs sm:text-sm font-semibold tracking-wider uppercase text-[var(--ink-primary)]">
                    {item.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[var(--ink-secondary)] leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Bloco B: Fluxo operacional ponta a ponta */}
      <div className="mt-10 border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
        <div className="px-5 py-2.5 border-b border-[var(--border-hairline)] font-mono text-[11px] tracking-widest uppercase text-[var(--ink-muted)]">
          FLUXO OPERACIONAL // DO EVENTO AO DESTINO
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-hairline)]">
          {PIPELINE_STAGES.map((stage) => (
            <div key={stage.step} className="p-5 space-y-2">
              <div className="font-mono text-[11px] tracking-widest uppercase text-[var(--ink-muted)]">
                {stage.step}
              </div>
              <div className="font-mono text-xs font-semibold tracking-wider uppercase text-[var(--ink-primary)]">
                {stage.title}
              </div>
              <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">
                {stage.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
