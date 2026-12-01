# Platform Integration — Frontend Control Plane

> Painel web multi-tenant em **React 19 + TypeScript + Vite 8 + Tailwind CSS v4** para governança de projetos, conectores dinâmicos, builder de regras JSONB e observabilidade de eventos/jobs/auditoria.

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

Backend oficial (Rails 8.1 + Solid Queue + Connector SDK): [plataform-integration](https://github.com/r1cardoPereira/plataform-integration)

---

## Destaques da Interface

- **Factory Catalog Sleeve Design System:** paleta matte carbon (`#0D0E10`) com modo claro opcional (`#F4F3EE`), bordas 1px sem ruído visual e códigos cromáticos por conector (`HUB-01`–`HUB-05`).
- **Formulários 100% orientados a schema (`GET /api/v1/connectors`):** qualquer novo conector adicionado no backend aparece automaticamente com validações e campos secretos mascarados.
- **Rotas URL reais:** `/projects`, `/integrations`, `/mappings`, `/events`, `/jobs`, `/audit`, `/dashboard` e `/admin` (RBAC).
- **Observabilidade operacional:** inspeção de payloads JSONB, reprocessamento manual (`retry`), testes ativos de handshake e logs de despacho.

---

## Setup Local

Pré-requisitos: Node 22+ e backend `plataform-integration` rodando em `http://localhost:3000`.

```bash
cp .env.example .env
npm ci
npm run dev
```

Acesse `http://localhost:3001` (credenciais demo do backend: `dev@hub.dev` / `password123`).

---

## Qualidade & Testes

```bash
npm run lint     # ESLint 10 (React Compiler + TypeScript)
npm run test     # Vitest + Testing Library
npm run build    # Typecheck (tsc -b) + bundle Vite
```

---

## Licença

Distribuído sob a licença **MIT**. Consulte [LICENSE](LICENSE).
