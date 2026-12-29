# DanooB Design Source of Truth

Updated: 2026-12-30

## Authority

The official Figma file is the sole visual design source of truth for DanooB:
- File: https://www.figma.com/design/6NeMrMzlnE12i4tpMEERAL
- Foundations node: 5:2
- Shared components node: 5:52
- Admin mobile screen observed: 4:711

Do not create a parallel visual language or treat the starter template's default theme as the product design.

## Approved design scope

The approved design system covers all six product panels in desktop and mobile layouts, including:
- color palette and typography
- shared components and component states
- Persian RTL and responsive behavior
- motion and accessibility
- dashboards, charts and analytical widgets

## Confirmed foundation values

These values were read from the Foundations frame in Figma and must be treated as design tokens, not re-invented:
- Action: #234BD4
- Text: #142443
- Data: #86E9CC
- Journey: #6933A9
- Active step: #FFCA55
- Chart dark: #102D38
- Typography: Noto Sans Arabic
- 8px spacing grid
- Mobile side margins: 20px
- Desktop side margins: 32px
- Card gap: 20px
- Card radius: 22px

## Responsive rules

- Below 768px: one column; right-side drawer navigation; prioritize primary actions and lists over charts; full-width primary actions.
- 768px–1023px: two columns with minimum 320px; collapsible navigation; move charts to a new row when space is insufficient.
- 1024px and above: right-side navigation; fluid two-column content; maximum overall content width 1440px.

## Accessibility and motion

- Minimum touch target: 48px.
- Text contrast target: at least 4.5:1.
- Visible keyboard focus and RTL-consistent focus order.
- Charts must expose numeric values and units, not rely on color alone, and provide a table alternative for assistive technology.
- Motion: touch feedback 120ms; step transitions 200ms; respect reduced-motion preferences and make transitions immediate when reduced motion is requested.

## Localization and performance

- Use logical start/end layout properties and RTL-aware component behavior.
- Keep Latin text, dates and times isolated correctly within Persian content.
- Format dates and numbers according to the active locale.
- Use only two font weights where practical.
- Load charts after primary content and reserve card dimensions while data loads.

## Implementation constraints

1. Preserve existing business logic, authorization boundaries, API contracts, database schema and workflows unless a separately approved change is required.
2. Reuse existing shadcn/Base UI components and the repository's feature architecture; do not rebuild working primitives without need.
3. No fabricated dashboard metrics. Use tenant-scoped backend data; show explicit loading, empty, error and permission states.
4. Every dashboard and navigation action must be functional, keyboard accessible and responsive.
5. Test viewport widths 320, 375, 768, 1024 and 1440px.
6. Keep all work on `danoob-foundation` and Neon development/feature branches. Never deploy changes to `main` or Production without explicit approval.

## Source-of-truth hierarchy

- Visual design and interaction specifications: Figma file above.
- Application source code: this GitHub repository, branch `danoob-foundation`.
- Data model and business rules: approved architecture docs and Neon migrations on development.
- Automation: n8n workflows, with n8n calling the DanooB API rather than PostgreSQL directly.

When a discrepancy is found, document it and reconcile it against the authoritative source before changing implementation.
