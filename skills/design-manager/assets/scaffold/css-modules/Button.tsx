import * as React from "react";
import { Button as BaseButton } from "@base-ui-components/react/button";
import styles from "./Button.module.css";

type Props = React.ComponentProps<typeof BaseButton>;

// Headless behavior from Base UI; presentation from a CSS Module that consumes
// var(--ds-*) tokens. Same role → same component across the app.
export function Button({ className, ...props }: Props) {
  const cls = className ? `${styles.button} ${className}` : styles.button;
  return <BaseButton {...props} className={cls} />;
}
