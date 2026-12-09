import * as React from "react";
import { Button as BaseButton } from "@base-ui-components/react/button";
import "./Button.css";

type Props = React.ComponentProps<typeof BaseButton>;

// Headless behavior from Base UI; presentation from a plain stylesheet whose
// rules consume var(--ds-*) tokens. Portable to any bundler with no CSS tooling.
export function Button({ className, ...props }: Props) {
  const cls = className ? `ds-button ${className}` : "ds-button";
  return <BaseButton {...props} className={cls} />;
}
