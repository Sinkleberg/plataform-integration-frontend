# Contribuindo com o Platform Integration Frontend

Obrigado pelo interesse em contribuir!

## Setup Local

```bash
cp .env.example .env
npm ci
npm run dev
```

Garanta que o backend Rails esteja rodando em `http://localhost:3000` (via `docker compose -f docker-compose.dev.yml up -d` no repositório `plataform-integration`).

---

## Convenções de UI & Arquitetura

- **Design Tokens (`DESIGN.md` / `src/index.css`):** utilize exclusivamente variáveis semânticas (`--bg-ground`, `--bg-surface`, `--border-hairline`, `--hub-*`, `--state-*`). Mantenha geometria retangular com bordas de `1px` nos dois temas (`dark` / `light`).
- **Formulários dirigidos por schema:** novos campos ou regras condicionais de conectores devem ser consumidos por `ConnectorForm.tsx` a partir de `GET /api/v1/connectors` (`visible_when` e `options`), sem `if/switch` hardcoded por `system_type`.
- **Variáveis de ambiente centralizadas (`src/config/env.ts`):** nunca adicione URLs `localhost` ou credenciais de teste diretamente nos componentes — use `getApiBaseUrl()` e `getDemoCredentials()`.
- **Testabilidade:** mantenha páginas compatíveis com testes unitários isolados em Vitest + Testing Library (`MemoryRouter` e mocks de API).

---

## Checklist Antes de Abrir PR

```bash
npm run lint     # ESLint 10 (0 erros / 0 avisos)
npm run test     # Vitest (suíte completa verde)
npm run build    # TypeScript + Vite build sem erros
```

- Garanta que `dist/` não contenha referências hardcoded de desenvolvimento.
- Mantenha PRs enxutos e focados (idealmente até 400 linhas alteradas e 10 arquivos).
