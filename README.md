# Plataforma de Integração Multitenant — Frontend

Este é o painel web de governança e monitoramento da Plataforma de Integração. A aplicação permite que empresas (Tenants) ingiram payloads de eventos, realizem mapeamentos de dados em tempo real (de/para) e configurem conexões seguras de destino (Salesforce, SAP e Webhooks).

---

## 📋 Fluxo de Negócios (Business Flow)

O fluxo principal do negócio descreve como os eventos são ingeridos, mapeados pela esteira de transformação e auditados até que o consumo seja cobrado no provedor financeiro recorrente:

```mermaid
graph TD
    Ingestao[1. Ingestão de Payload JSON] --> Mapeamento[2. Mapeamento de De/Para]
    Mapeamento --> Despacho[3. Despacho pela Fila de Jobs]
    Despacho --> Observabilidade[4. Painel de Eventos e Auditoria]
    Observabilidade --> Bilhetagem[5. Simulação de Billing - Stripe / Mercado Pago]
```

---

## 🛠️ Tecnologias e Configuração

*   **Core**: React + TypeScript
*   **Compilador & Bundler**: Vite
*   **Estilização**: Tailwind CSS
*   **Estado Global**: Zustand
*   **Ícones**: Lucide React

### Scripts Disponíveis

*   `npm run dev`: Inicia o servidor local de desenvolvimento.
*   `npm run build`: Valida o TypeScript e empacota para produção.
*   `npm run test`: Executa os testes unitários utilizando Vitest.

---

## 📐 Documentação Técnica

Para entender a topologia técnica detalhada, responsabilidades de componentes, diagramas técnicos e decisões arquiteturais de projeto, consulte:

👉 **[ARCHITECTURE.md](file:///home/joserpereira/ruby/plataform-integration-frontend/ARCHITECTURE.md)**
