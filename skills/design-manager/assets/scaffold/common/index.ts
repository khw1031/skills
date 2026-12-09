// Design-system barrel. Adapters extend this with their own component exports.
// Token values live in tokens.css as --ds-* CSS custom properties, materialized
// from design-wiki/tokens.json via `design-manager.mjs tokens-sync`.
export const DS_VAR_PREFIX = "--ds-" as const;
export { Button } from "./components/Button";
