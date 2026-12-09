// Bridge --ds-* tokens into a Tailwind v3 theme extension. Spread into
// `theme.extend` in tailwind.config.*. Values stay as var() so tokens.css
// remains the single source; `tokens-sync` regenerates tokens.css.
module.exports = {
  colors: {
    action: {
      DEFAULT: "var(--ds-color-action)",
      hover: "var(--ds-color-action-hover)",
      active: "var(--ds-color-action-active)",
      fg: "var(--ds-color-action-fg)",
    },
    fg: "var(--ds-color-fg)",
    muted: "var(--ds-color-muted)",
    surface: "var(--ds-color-surface)",
    border: "var(--ds-color-border)",
  },
  borderRadius: {
    sm: "var(--ds-radius-sm)",
    md: "var(--ds-radius-md)",
    lg: "var(--ds-radius-lg)",
  },
  fontFamily: {
    sans: "var(--ds-font-sans)",
  },
};
