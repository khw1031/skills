import * as React from "react";
import { Button as BaseButton } from "@base-ui-components/react/button";
import { button } from "./Button.css";

type Props = React.ComponentProps<typeof BaseButton>;

// Headless behavior from Base UI; presentation from a vanilla-extract recipe
// that consumes var(--ds-*) tokens. Same role → same component across the app.
export function Button({ className, ...props }: Props) {
  const cls = className ? `${button} ${className}` : button;
  return <BaseButton {...props} className={cls} />;
}
