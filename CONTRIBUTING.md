# Contribuindo com o Platform Integration Frontend

Obrigado pelo interesse em contribuir!

## Setup Local

```bash
cp .env.example .env
npm ci
npm run dev
```

Garanta que o backend Rails esteja rodando em `http://localhost:3000` (via `docker compose -f docker-compose.dev.yml up -d`).

## Convenções de UI & Arquitetura

- Siga os tokens documentados em [DESIGN.md](DESIGN.md) e [src/index.css](src/index.css).
- Formulários de conectores devem consumir o catálogo dinâmico de `GET /api/v1/connectors` via `ConnectorForm` sem adicionar `if/switch` hardcoded por `system_type`.
- Mantenha componentes de página isolados de contexto obrigatório de Router para facilitar testes unitários com Testing Library.

## Checklist Antes de Abrir PR

```bash
npm run lint
npm run test
npm run build
```

- Zero erros de ESLint, 100% dos testes Vitest passando e build limpo.
- Mantenha PRs enxutos (idealmente abaixo de 400 linhas alteradas).
