# Platform Integration — Control Plane (Frontend)

> Painel web multi-tenant construído em **React 19 + TypeScript + Vite 8 + Tailwind CSS v4** para governança de projetos, **conectores dinâmicos orientados por schema**, builder de regras JSONB e observabilidade de eventos, filas Solid Queue e logs de auditoria.

[![CI](https://github.com/r1cardoPereira/plataform-integration-frontend/actions/workflows/ci.yml/badge.svg)](https://github.com/r1cardoPereira/plataform-integration-frontend/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](package.json)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](tsconfig.json)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)](vite.config.ts)

- **Live App (Vercel):** https://plataform-integration.vercel.app
- **Backend API (Rails 8.1 + Connector SDK):** [plataform-integration](https://github.com/r1cardoPereira/plataform-integration)
- **Documentação Técnica:** [ARCHITECTURE.md](ARCHITECTURE.md) · [DESIGN.md](DESIGN.md) · [CONTRIBUTING.md](CONTRIBUTING.md)

---

## Tour Visual da Plataforma

![Demo ao vivo da plataforma — ingestão 202/409, conectores dinâmicos e MCP Server](docs/screenshots/demo-tour.gif)

### 1. Tela Inicial (Catálogo Cromático + Pulsar Solid Queue + Sign-In)
![Home — Catálogo e Acesso Tenant](docs/screenshots/01-home-catalog.png)

### 2. Página `/sobre` — Proposta de Valor & Fluxo Operacional
![Página Sobre — Proposta de Valor](docs/screenshots/02-about-overview.png)

### 3. Gestão de Projetos, `X-API-KEY` & cURL Pronto para Ingestão
![Projetos e API Keys](docs/screenshots/03-projects-curl.png)

### 4. Conectores Gerados pelo Backend (`GET /api/v1/connectors`) & Fluxos Condicionais
| Conexões Ativas (Segredos Mascarados) | Salesforce CRM (3 Fluxos via `visible_when`) |
|---|---|
| ![Conexões de Saída](docs/screenshots/04-connectors-list.png) | ![Formulário Dinâmico Salesforce](docs/screenshots/05-salesforce-auth-flows.png) |

### 5. Motor de Mapeamento JSONB & Telemetria em Tempo Real
| Builder de Regras JSONB | Dashboard & Métricas |
|---|---|
| ![Builder de Mapeamentos JSONB](docs/screenshots/06-mappings-jsonb.png) | ![Dashboard e Métricas](docs/screenshots/07-dashboard-metrics.png) |

### 6. Simulador de Eventos (`202` + `409` Idempotência) & Agentes IA (MCP)
| Simulador de Eventos (`X-API-KEY`) | Agentes IA — MCP Server (`08 Agentes IA`) |
|---|---|
| ![Simulador de Eventos na UI](docs/screenshots/08-event-simulator-409.png) | ![Tokens MCP para Agentes IA](docs/screenshots/09-mcp-agent-tokens.png) |

---

## Destaques Técnicos

- **Factory Catalog Sleeve Design System:** paleta matte carbon (`#0D0E10`) com modo claro opcional (`#F4F3EE`), bordas de `1px`, gráfico de pulso em `<canvas>` (`PulsarCanvas.tsx`) e código cromático por conector (`HUB-01`–`HUB-05`). Consulte [DESIGN.md](DESIGN.md).
- **Simulador de Eventos na UI (`EventSimulatorModal.tsx`):** presets prontos (`order.paid`, `customer.created`, `invoice.overdue`), validação JSON, envio real via `X-API-KEY` sem abrir terminal, alerta de idempotência `HTTP 409` e polling ao vivo do Solid Queue nas telas `Projetos` e `Mesa de Eventos`.
- **Agentes IA — MCP Server (`McpTokens.tsx`):** emissão única de tokens pessoais (`pi_mcp_...`), seleção granular de escopos (`events:read`, `events:retry`, `connectors:read`, `connectors:test`), expiração, revogação imediata e snippets prontos para **Claude Desktop**, **Cursor** e **Antigravity**.
- **Formulários 100% dirigidos por schema (`ConnectorForm.tsx`):** consome `GET /api/v1/connectors`, renderiza selects com opções `{ value, label }`, interpreta visibilidade condicional `visible_when` (3 fluxos do Salesforce, SAP OData/RFC, Supabase Insert/Upsert) e preserva segredos mascarados (`••••••••`).
- **Configuração sem dev hardcode (`src/config/env.ts`):** zero URL `localhost` ou credencial hardcoded no bundle de produção (`getApiBaseUrl()` + `getDemoCredentials()` opcionais via `VITE_DEMO_EMAIL` / `VITE_DEMO_PASSWORD`).
- **Roteamento SPA pronto para Vercel (`vercel.json`):** deep links e refresh em `/sobre`, `/projects`, `/integrations`, `/mappings`, `/events`, `/jobs`, `/audit`, `/dashboard`, `/mcp-tokens` e `/admin` funcionam nativamente.
- **RBAC no Control Plane:** controle estrito por perfil (`master_admin`, `admin_customer`, `regular`), mascarando API keys e ocultando ações destrutivas ou gestão MCP para operadores comuns.

---

## Estrutura do Projeto

```text
src/
├── api/             # Cliente Axios + interceptors JWT e tratamento 401
├── config/          # env.ts: getApiBaseUrl() e getDemoCredentials()
├── components/
│   ├── events/      # EventSimulatorModal.tsx + eventPresets.ts
│   ├── home/        # PlatformOverviewSection.tsx (/sobre)
│   ├── integrations/# ConnectorForm.tsx (visible_when) + ConnectionTestModal.tsx
│   ├── mcp/         # McpTokenCreatedBanner.tsx + mcpConfigSnippet.ts
│   ├── MappingBuilder.tsx
│   ├── PulsarCanvas.tsx
│   └── Sidebar.tsx
├── pages/           # Home, About, Onboarding, Projects, Integrations, Events, Jobs, AuditLogs, Dashboard, McpTokens, MasterAdmin
├── store/           # authStore (Zustand: JWT, usuário e projeto ativo)
└── types/           # Contratos TypeScript e catálogo fallback dos conectores
```

---

## Setup Local — Passo a Passo Completo (Full-Stack)

Você precisa apenas de **Git**, **Docker + Docker Compose** (para subir a API/banco) e **Node.js 22+**.

### Passo 1 — Subir a API Backend (`plataform-integration`)

```bash
# 1. Clone o repositório da API e entre na pasta
git clone https://github.com/r1cardoPereira/plataform-integration.git
cd plataform-integration

# 2. Suba PostgreSQL 16, Redis, API Rails e Solid Queue Worker (~1-2 min no 1º build)
docker compose -f docker-compose.dev.yml up -d --build

# 3. Crie o banco e popule usuário/projeto/conectores demo
docker compose -f docker-compose.dev.yml exec web bin/rails db:prepare db:seed
```

Confirme com `curl http://localhost:3000/up` (esperado `HTTP 200`).

### Passo 2 — Configurar e subir este Painel Web

Em outro terminal:

```bash
git clone https://github.com/r1cardoPereira/plataform-integration-frontend.git
cd plataform-integration-frontend
cp .env.example .env
npm ci
npm run dev
```

*(Dica no Linux)* Se `npm run dev` atingir o limite de watchers (`EMFILE: too many open files`), suba usando o bundle de preview apontando para a API local:

```bash
VITE_API_URL=http://localhost:3000 npm run build && npx vite preview --port 3001 --strictPort
```

Acesse **`http://localhost:3001`**.

### Passo 3 — Primeiro Teste Guiado na Interface (1 Minuto)

1. Entre com a conta demo **`dev@hub.dev`** / senha **`password123`** (ou `admin@hub.com` para ver também o console `/admin`).
2. Em **01 Projetos & API Keys**, clique em **Ativar Projeto** no card `E-commerce Events Hub` (isso libera os menus `02` a `07`).
3. Clique em **Simular Evento**, escolha um preset (ex.: `Pedido Pago`) e clique em **Disparar Evento**:
   - Na 1ª tentativa, retorna **`HTTP 202 — Aceito na fila`** e acompanha a execução do Solid Queue.
   - Na 2ª tentativa com o mesmo `EXTERNAL ID`, retorna **`HTTP 409 — Idempotência (Duplicado)`**.
4. Abra **08 Agentes IA (MCP)** (`/mcp-tokens`), gere um token `pi_mcp_...` escolhendo os escopos mínimos e copie o bloco `mcpServers` JSON pronto para **Claude Desktop**, **Cursor** ou **Antigravity**.

> **Nota sobre URL em Produção (VPS / Vercel):** na tela **08 Agentes IA (MCP)**, a URL exibida no JSON é resolvida automaticamente por [`src/config/env.ts`](src/config/env.ts) — quando o painel estiver apontando para uma API em produção (`VITE_API_URL` ou mesmo domínio), o snippet já vem pronto com `https://sua-api.com/api/v1/mcp`.

### Solução Rápida de Problemas

- **Tela carrega mas login falha:** verifique se a API está respondendo em `http://localhost:3000/up` e se `VITE_API_URL=http://localhost:3000` está no `.env`.
- **Erro de CORS em produção:** adicione a URL exata do frontend (ex.: `https://meu-hub.vercel.app`) na variável `CORS_ORIGINS` do backend.

### Variáveis de Ambiente

| Variável | Padrão em Dev | Descrição |
|---|---|---|
| `VITE_API_URL` | `http://localhost:3000` (apenas `DEV`) | URL base da API Rails. Em produção sem `VITE_API_URL`, usa `window.location.origin` automaticamente. |
| `VITE_DEMO_EMAIL` | *(vazio)* | Opcional: exibe bloco `LIVE SANDBOX // DEMO ACCESS` na tela de login para ambientes de demonstração. |
| `VITE_DEMO_PASSWORD` | *(vazio)* | Opcional: senha preenchida pelo botão **PREENCHER CREDENCIAIS DEMO** quando ambas as variáveis estiverem definidas. |

---

## Deploy em Produção (Vercel ou Mesmo Domínio)

1. Conecte este repositório na **Vercel** (preset Vite; build `npm run build`, saída `dist`).
2. Cadastre a variável **`VITE_API_URL`** apontando para a URL HTTPS da sua API Rails (ex.: `https://api.seu-dominio.com`).
3. Garanta que o domínio da Vercel esteja liberado em **`CORS_ORIGINS`** e **`FRONTEND_URL`** no backend.
4. O arquivo [`vercel.json`](vercel.json) configura o rewrite SPA (`/(.*) -> /index.html`) para permitir atualização de página (`F5`) e acesso direto a qualquer rota da aplicação sem `404`.

---

## Qualidade & Testes

```bash
npm run lint     # ESLint 10 (React Compiler + TypeScript)
npm run test     # Vitest + Testing Library (32 testes / 13 arquivos)
npm run build    # Typecheck (tsc -b) + bundle Vite de produção
```

---

## Licença

Distribuído sob a licença **MIT**. Consulte [LICENSE](LICENSE).
