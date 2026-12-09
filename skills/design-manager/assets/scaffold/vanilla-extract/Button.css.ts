import { style } from "@vanilla-extract/css";

// Static var() references keep tokens.css as the single source of truth;
// vanilla-extract only composes the class. --ds-* values are resolved at runtime.
export const button = style({
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  userSelect: "none",
  padding: "var(--ds-space-2) var(--ds-space-4)",
  border: "none",
  borderRadius: "var(--ds-radius-md)",
  fontFamily: "var(--ds-font-sans)",
  fontSize: "var(--ds-text-md)",
  fontWeight: "var(--ds-weight-semibold)",
  color: "var(--ds-color-action-fg)",
  background: "var(--ds-color-action)",
  cursor: "pointer",
  selectors: {
    "&:hover": { background: "var(--ds-color-action-hover)" },
    "&:active": { background: "var(--ds-color-action-active)" },
    "&:focus-visible": {
      outline: "2px solid var(--ds-color-focus)",
      outlineOffset: "2px",
    },
  },
});
