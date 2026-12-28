# Design system

Scaffolded by `design-manager`. Structure:

- `src/tokens.css` — `--ds-*` CSS custom properties, materialized from
  `design-wiki/tokens.json` (DTCG). Regenerate with `tokens-sync`; do not
  hand-edit values.
- `src/components/` — components built on Base UI headless primitives
  (`@base-ui-components/react`), styled with the detected CSS stack while
  consuming `var(--ds-*)` tokens. Same role → same component.
- `src/index.ts` — public barrel.

Direction (color mode, type scale, density, primitives) is recorded in
`design-wiki/`: decisions a person made, rules from their corrections, and
situation records for what an agent picked. This package materializes that
direction; it never overrides a decided one.
