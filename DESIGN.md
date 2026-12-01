---
name: Platform Integration — Factory Catalog Sleeve
world: brand-identity-canon-saville-catalog-sleeve
colors:
  bg-ground-dark: "#0D0E10"
  bg-surface-dark: "#131518"
  bg-elevated-dark: "#1A1D21"
  border-hairline-dark: "#25282E"
  border-strong-dark: "#3A3F47"
  ink-primary-dark: "#F4F4F2"
  ink-secondary-dark: "#A1A7B3"
  ink-muted-dark: "#6B7280"
  bg-ground-light: "#F4F3EE"
  bg-surface-light: "#FFFFFF"
  bg-elevated-light: "#EAE8E1"
  border-hairline-light: "#D4D1C7"
  border-strong-light: "#9CA3AF"
  ink-primary-light: "#111214"
  ink-secondary-light: "#4B5563"
  hub-webhook: "#E63946"
  hub-supabase: "#2A9D8F"
  hub-slack: "#E9C46A"
  hub-slack-light: "#C69C2B"
  hub-salesforce: "#457B9D"
  hub-sap: "#94A3B8"
  hub-fallback: "#64748B"
  state-success: "#2A9D8F"
  state-success-light: "#1F7A6E"
  state-warn: "#E9C46A"
  state-warn-light: "#B78B1E"
  state-danger: "#E63946"
  state-danger-light: "#D62839"
  state-info: "#457B9D"
  state-info-light: "#3A6B8C"
typography:
  display: { fontFamily: "'Barlow Condensed', system-ui, sans-serif", weights: [500, 600, 700] }
  sans: { fontFamily: "'Archivo', system-ui, -apple-system, sans-serif", weights: [400, 500, 600, 700] }
  mono: { fontFamily: "'JetBrains Mono', ui-monospace, SFMono-Regular, monospace", weights: [400, 500, 600] }
rounded:
  none: "0px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
---

# Platform Integration Design System (Factory Catalog Sleeve)

## Overview
Matte editorial-industrial design system anchored by `brand-identity-canon-saville-catalog-sleeve`: stark carbon-black (`#0D0E10`) default ground with an archival warm-paper light mode (`#F4F3EE`), 1px structural hairlines, zero gradients, zero neon glow, zero rounded SaaS blobs.

## Color Roles
- **Ground & Surfaces:** Matte carbon (`#0D0E10` -> `#131518` -> `#1A1D21`) in dark mode; warm archival paper (`#F4F3EE` -> `#FFFFFF` -> `#EAE8E1`) in light mode.
- **Industrial Connector Codes (`HUB-01`–`HUB-05`):**
  - `webhook` (`HUB-01`): `#E63946`
  - `supabase` (`HUB-02`): `#2A9D8F`
  - `slack` (`HUB-03`): `#E9C46A` (`#C69C2B` in light mode)
  - `salesforce` (`HUB-04`): `#457B9D`
  - `sap` (`HUB-05`): `#94A3B8` (`#64748B` fallback / light mode)
- **Semantic Status:** Success `#2A9D8F`, Warning `#E9C46A`, Danger `#E63946`, Info `#457B9D`.

## Typography & Hierarchy
- **Display (`Barlow Condensed`):** Uppercase section headings and KPI figures (`tabular-nums`).
- **UI Body (`Archivo`):** Crisp forms, descriptions, and table cells.
- **Technical Data (`JetBrains Mono`):** Catalog numbers (`01`–`07`, `HUB-01`–`HUB-05`), API endpoints, JSON payloads, masked secrets, and buttons.

## Component Rules
- **Sharp Geometry (`0px` radius):** All containers, tables, inputs, and buttons use clean rectangular 1px hairline borders.
- **Active Catalog Navigation:** Inverted plate (`--bg-inverted` / `--ink-inverted`) with a 6px `#E63946` right accent strip.
- **Browser Surfaces:** Custom thin scrollbars, `--hub-webhook` text selection highlight, `--hub-supabase` focus ring.
