# Design system

Scaffolded by `design-manager`. Structure:

- `src/tokens.css` — `--ds-*` CSS custom properties, materialized from
  `design-wiki/tokens.json` (DTCG). Regenerate with `tokens-sync`; do not
  hand-edit values.
- `src/components/` — components built on Base UI headless primitives
  (`@base-ui-components/react`), styled with the detected CSS stack while
  consuming `var(--ds-*)` tokens. Same role → same component.
- `src/index.ts` — public barrel.

Direction changes (color mode, type scale, density, primitives) are recorded as
`design-wiki/` decisions before they land here. This package materializes
decided direction; it does not decide it.
