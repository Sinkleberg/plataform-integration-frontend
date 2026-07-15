---
name: Hub Integration Design Tokens
colors:
  primary: "#2563eb"
  primary-hover: "#1d4ed8"
  success: "#16a34a"
  success-hover: "#15803d"
  danger: "#dc2626"
  danger-hover: "#b91c1c"
  background-light: "#f8fafc"
  background-dark: "#030712"
  surface-light: "#ffffff"
  surface-dark: "#111827"
  border-light: "#e2e8f0"
  border-dark: "#1f2937"
typography:
  headline-lg: { fontFamily: "system-ui, -apple-system, sans-serif", fontSize: "20px", fontWeight: 700, lineHeight: 1.2 }
  body-md: { fontFamily: "system-ui, -apple-system, sans-serif", fontSize: "14px", fontWeight: 400, lineHeight: 1.5 }
  label-sm: { fontFamily: "system-ui, -apple-system, sans-serif", fontSize: "12px", fontWeight: 500, lineHeight: 1.4 }
rounded:
  sm: "4px"
  md: "8px"
  lg: "12px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
---

# Hub Integration

## Overview
Visual layout guidelines for Hub Integration dashboard components, focusing on forms, mappings, and external services integrations.

## Colors
- **Primary:** Dynamic brand highlight color (Blue-600) used for links, focus states, and key call-to-actions.
- **Success:** Green-600 used to confirm success, saving, and active status.
- **Danger:** Red-600 for delete operations, warning banners, and error feedback.

## Typography
- Headlines use a bold `headline-lg` hierarchy.
- Text inputs and descriptive values use `body-md` for legibility.
- Sub-labels and meta information use `label-sm`.

## Do's and Don'ts
- **Do** use consistent rounded-lg (`12px`) for components/cards and rounded-md (`8px`) for inputs.
- **Don't** mix design tokens and keep backgrounds well-contrasted with text.
- **Do** validate user input like JSON before letting them submit.
