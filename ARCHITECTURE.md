# Arquitetura do Frontend — Platform Integration

Este documento descreve a arquitetura em camadas, contratos dinâmicos dirigidos por schema, roteamento SPA e modelo RBAC do **Platform Integration Control Plane**.

---

## 1. Arquitetura em Camadas

O frontend segue separação clara entre **Configuração de Ambiente**, **Camada HTTP/JWT**, **Estado Global (Zustand)** e **Componentes de Apresentação**:

```mermaid
graph TB
    subgraph Presentation ["Apresentação (React 19 + Tailwind CSS v4)"]
        Public["Rotas Públicas: Home (/) · Sobre (/sobre)"]
        Workspace["Workspace Autenticado: Projects · Integrations · MappingBuilder · Events · Jobs · Audit · Dashboard · MasterAdmin"]
    end

    subgraph DomainUI ["Componentes Schema-Driven"]
        Form["ConnectorForm.tsx\n(visible_when · secret AES-256)"]
        Modal["ConnectionTestModal.tsx\n(Handshake & Latência ms)"]
    end

    subgraph StateHTTP ["Estado Global & Cliente HTTP"]
        Store["authStore (Zustand)\nJWT · user · activeProjectId"]
        Env["src/config/env.ts\ngetApiBaseUrl() · getDemoCredentials()"]
        API["src/api/api.ts (Axios)\nBearer JWT + Auto-Logout 401"]
    end

    Rails[("Rails 8.1 API\n/api/v1/*")]

    Public --> Env
    Workspace --> Form & Modal
    Workspace --> Store
    Form --> API
    Modal --> API
    API --> Env
    API --> Store
    API -->|HTTPS JSON| Rails
```

---

## 2. Formulários Dinâmicos Dirigidos pelo Backend (`ConnectorForm`)

Em vez de manter formulários hardcoded por conector no frontend, o `ConnectorForm.tsx` lê os metadados publicados por `GET /api/v1/connectors` (com fallback tipado em `src/types/connectors.ts`) e resolve em runtime:

1. **Opções rotuladas (`{ value, label }`):** suporte a selects legíveis como `Fluxo de Autenticação` (Salesforce), `Modo de Escrita` (Supabase) e `Protocolo` (SAP).
2. **Visibilidade condicional (`visible_when`):** avaliada dinamicamente a cada mudança de estado em `isFieldVisible(field, credentials)`; campos ocultos são excluídos da validação e do submit.
3. **Compatibilidade com credenciais legadas:** quando uma conexão Salesforce antiga não possui `auth_strategy` explícito, `buildInitialCredentials` infere o fluxo correto pelos campos persistidos (`username`, `refresh_token` ou `oauth_webflow`).
4. **Segredos mascarados:** campos marcados com `secret: true` exibem selo `AES-256-GCM` e mantêm `"••••••••"` preservando o segredo real no backend durante edições.

---

## 3. Roteamento SPA & Deploy na Vercel

| Rota | Acesso | Responsabilidade |
|---|---|---|
| `/` | Pública | Tela inicial (`Home.tsx`): catálogo cromático `HUB-01..HUB-05`, PulsarCanvas, Gateway Check e Sign-In / OAuth2. |
| `/sobre` | Pública e Autenticada | `About.tsx` / `PlatformOverviewSection.tsx`: proposta de valor (`VAL-01..VAL-04`) e pipeline operacional `01..04`. |
| `/onboarding` | Autenticada (`onboardingRequired`) | Fluxo inicial de criação de organização pós-OAuth. |
| `/projects` | Autenticada | Gestão de projetos de ingestão, `X-API-KEY` e gerador de `cURL`. |
| `/integrations` | Projeto Ativo | Listagem, criação dinâmica (`ConnectorForm`), OAuth authorize e handshake (`ConnectionTestModal`). |
| `/mappings` | Projeto Ativo | `MappingBuilder.tsx`: contratos de extração/transformação JSONB por `event_type`. |
| `/events` · `/jobs` · `/audit` | Projeto Ativo | Inspeção de payloads, status Solid Queue, retry manual e trilha de auditoria. |
| `/dashboard` | Projeto Ativo | Telemetria e métricas consolidadas do projeto. |
| `/admin` | `master_admin` | `MasterAdmin.tsx`: gestão multi-tenant de organizações e usuários. |

- [`vercel.json`](vercel.json) define `{ "source": "/(.*)", "destination": "/index.html" }` para garantir que reloads (`F5`) em qualquer rota SPA funcionem em produção sem `404`.

---

## 4. Controle de Acesso Baseado em Perfis (RBAC)

```mermaid
graph TD
    User["Usuário Autenticado"] --> Role{"authStore.user.role"}
    Role -->|master_admin| Master["Acesso total + Console /admin + Gestão de Tenants"]
    Role -->|admin_customer| TenantAdmin["Cria/edita Projetos, Integrações, Mapeamentos e Retry dentro do tenant"]
    Role -->|regular| Reader["Modo leitura: oculta mutações e mantém API Keys mascaradas"]
```

---

## 5. Diretrizes de Design System

Consulte [`DESIGN.md`](DESIGN.md) e [`src/index.css`](src/index.css) para tokens CSS (`--bg-ground`, `--bg-surface`, `--hub-*`, `--state-*`), escala tipográfica (`Barlow Condensed`, `Archivo`, `JetBrains Mono`) e regras de tema claro/escuro.
