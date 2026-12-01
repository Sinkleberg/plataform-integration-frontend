# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Engineering teams, platform/integration developers, and open-source contributors self-hosting an event-driven integration hub to ingest, transform (JSONB rules), and route events across external services without per-task SaaS lock-in. Evaluators and technical recruiters also inspect the public landing surface and repository via GitHub and LinkedIn case study links.

## Product Purpose

Multi-tenant open-source (MIT) control plane for managing projects and ingestion API keys, configuring encrypted destination connectors (HTTP Webhook, Supabase PostgREST, Slack, Salesforce, SAP), authoring no-code JSONB field mappings, inspecting ingested events, background dispatch jobs, and immutable audit logs, and triggering event retries or live connection handshakes.

## Positioning

Self-hosted, Rails 8.1 + React 19 event-driven iPaaS featuring AES-256-GCM credential encryption, schema-driven pluggable Connector SDK (a single Ruby connector class exposes its metadata and credential form schema to the UI via `/api/v1/connectors`), and strict multi-tenant isolation.

## Operating Context

Developers and integration operators configure projects, destination connectors, and field mappings during setup, test live handshakes against external endpoints, and then return to Events, Dispatch Jobs, Audit Logs, and Metrics to diagnose failures and trigger retries. Public visitors arrive at the entry route to understand the architecture, check gateway health, or sign in via email/password or Google/GitHub OAuth.

## Capabilities and Constraints

- Multi-tenant RBAC (`regular` read-only with masked keys, `admin_customer` full tenant management, `master_admin` tenant/user provisioning console).
- Authentication via JWT (`Authorization` header rotation), Google/GitHub OAuth2, and post-OAuth organization onboarding.
- Dynamic connector catalog fetched from `/api/v1/connectors`, with secret fields masked as `"••••••••"` in API responses.
- Frontend stack: React 19, TypeScript, Vite 8, Tailwind CSS v4, Zustand 5, React Router 7, React Hook Form + Zod 4, Axios, Vitest + Testing Library.
- Constraints from user mandate: eliminate AI-generic look, remove internal `"Fase 1/2/3"` navigation labels and decorative emojis from UI chrome, remove fictional ROI calculator and unverified SLA/customer claims from the entry page, and present an honest open-source engineering control plane.

## Evidence on Hand

- Live backend repository (`plataform-integration`) with Rails 8.1 API, RSpec suite, Swagger `/api-docs`, `docker-compose.dev.yml`, and 5 registered connectors (`webhook`, `supabase`, `slack`, `salesforce`, `sap`).
- Live frontend repository (`plataform-integration-frontend`) with Vitest + Testing Library suite.
- Explicit absences: NO verified production customer logos, testimonials, pricing tiers, SOC 2 / ISO 27001 certifications, or SLA uptime benchmarks exist on record — future UI and copy must never fabricate them.

## Product Principles

- Honest engineering over SaaS hype: state only real capabilities, architecture, and verifiable behavior.
- Schema-driven extensibility: connector forms and validation follow backend `/api/v1/connectors` metadata rather than hardcoded UI branches.
- Operational clarity over decorative chrome: dense, scannable tables, clear status semantics, and predictable keyboard/URL navigation.
- Tenant isolation and secret safety by default: never expose raw secret values or bypass RBAC visibility boundaries.
