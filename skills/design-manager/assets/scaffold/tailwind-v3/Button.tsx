import * as React from "react";
import { Button as BaseButton } from "@base-ui-components/react/button";

type Props = React.ComponentProps<typeof BaseButton>;

// Headless behavior from Base UI; presentation via Tailwind arbitrary values
// that resolve the --ds-* tokens. Same role → same component across the app.
export function Button({ className = "", ...props }: Props) {
  return (
    <BaseButton
      {...props}
      className={[
        "inline-flex items-center justify-center select-none",
        "px-[var(--ds-space-4)] py-[var(--ds-space-2)]",
        "rounded-[var(--ds-radius-md)] text-[length:var(--ds-text-md)]",
        "font-[var(--ds-weight-semibold)]",
        "bg-[var(--ds-color-action)] text-[var(--ds-color-action-fg)]",
        "hover:bg-[var(--ds-color-action-hover)] active:bg-[var(--ds-color-action-active)]",
        "outline-none focus-visible:ring-2 focus-visible:ring-[var(--ds-color-focus)]",
        className,
      ].join(" ")}
    />
  );
}
