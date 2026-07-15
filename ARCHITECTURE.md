# Arquitetura do Frontend — Plataforma de Integração

Este documento detalha o design técnico, fluxo de dados e decisões arquiteturais adotadas no frontend da plataforma.

---

## 1. Visão Geral da Arquitetura

O frontend é construído sob uma arquitetura limpa em camadas (UI Component -> API Integration -> Global Store), garantindo o desacoplamento de lógica de negócio em relação à renderização.

### Fluxo de Negócios (Business Flow)

O diagrama a seguir descreve o fluxo de ponta a ponta desde a recepção de eventos de origem até o faturamento do cliente:

```mermaid
graph TD
    A[Origem de Eventos] -->|Payload JSON| B(Mesa de Ingestão de Eventos)
    B -->|Mapeamento de De/Para| C(Motor de Regras de Transformação)
    C -->|Fila de Jobs de Despacho| D{Conexões de Saída}
    D -->|Sucesso / Falha| E(Logs de Auditoria & Observabilidade)
    E -->|Consumo Bilhetado $0.002| F(Faturamento Recorrente - Stripe / Mercado Pago)
    F -->|Faturas Geradas| G(Console Master Admin)
```

---

## 2. Arquitetura Técnica do Sistema

A topologia do frontend separa as rotas protegidas, o gerenciamento de estado global de projetos e as páginas de integração/observabilidade:

```mermaid
graph TB
    subgraph "Camada de Apresentação (React + Tailwind)"
        A[Sidebar / Navigation]
        B[Dashboard de Métricas]
        C[Mesa de Eventos & Reprocessamento]
        D[Mapeamento de Contratos]
        E[Conexões de Saída]
        F[Console Master Admin]
    end

    subgraph "Camada de Estado & Clientes API"
        G[Store Auth/Project - Zustand]
        H[API Client - Axios com Interceptor]
    end

    subgraph "Serviços Externos & Backend"
        I[Backend API Rails]
        J[Provedores Recorrentes - Stripe / Mercado Pago]
    end

    A --> G
    B -.-> G
    C --> H
    D --> H
    E --> H
    F --> H
    H --> I
    F -.-> J
```

---

## 3. Componentes e Responsabilidades

| Componente / Rota | Responsabilidade Principal |
| :--- | :--- |
| **`Dashboard`** | Visão analítica de ingestão, taxa de sucesso de envio de payloads e status geral de saúde do projeto. |
| **`Events` / `Jobs`** | Observabilidade técnica em tempo real das mensagens trafegadas, com suporte a polling automático e retry manual de entregas falhas. |
| **`Integrations`** | Cadastro encriptado no backend de alvos de entrega de dados (Webhooks, Salesforce, SAP). |
| **`MappingBuilder`** | Regras interativas de transformação de campos JSON com suporte a visualizador colapsável dos contratos ativos. |
| **`MasterAdmin`** | Governança corporativa do projeto: visualização de cotas máximas da API, histórico de faturas e simulação de conexões financeiras recorrentes. |

---

## 4. Decisões Arquiteturais (ADRs)

*   **Zustand para Estado Global**: Centraliza o projeto ativo e as sessões de usuário de forma leve sem renderizações redundantes.
*   **Contratos Expansíveis (Acordeão)**: Otimização da densidade de dados na tela de mapeamentos para evitar scroll excessivo e facilitar a leitura de esquemas JSON longos.
*   **Simulador de Billing Desacoplado**: Permite testar diferentes provedores de pagamento recorrente (Stripe vs Mercado Pago) sem acoplamento a bibliotecas proprietárias no build inicial.

---

## 5. Segurança e Controle de Acesso (RBAC)

A plataforma aplica restrições de permissões baseadas no perfil do usuário (`authStore.user.role`) diretamente na interface para prevenir operações não autorizadas:

*   **Administrador (`master_admin`)**: Acesso irrestrito de escrita, edição e remoção em todas as seções (Projetos, Integrações e Mapeamentos). Visualização completa de tokens de API.
*   **Operador (`regular`)**: Acesso em modo exclusivamente de leitura (read-only) para monitoramento de métricas, histórico de execuções de jobs e visualização de mapeamentos contratados. Banners informativos alertam sobre o status de leitura, e controles de criação, edição e exclusão de recursos são ocultados, além do mascaramento permanente de chaves de API do projeto.

O fluxo de controle segue o seguinte padrão:

```mermaid
graph TD
    A[Usuário Autenticado] --> B{Verifica user.role}
    B -->|master_admin| C[Permite Criar/Editar/Excluir & Exibe API Keys]
    B -->|regular / Outro| D[Modo Leitura, Mascara API Keys & Oculta Botões de Ação]
```
