import * as React from "react";
import styled from "styled-components";
import { Button as BaseButton } from "@base-ui-components/react/button";

// Headless behavior from Base UI wrapped by styled-components; the template
// consumes var(--ds-*) tokens so tokens.css stays the single source.
const StyledButton = styled(BaseButton)`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  user-select: none;
  padding: var(--ds-space-2) var(--ds-space-4);
  border: none;
  border-radius: var(--ds-radius-md);
  font-family: var(--ds-font-sans);
  font-size: var(--ds-text-md);
  font-weight: var(--ds-weight-semibold);
  color: var(--ds-color-action-fg);
  background: var(--ds-color-action);
  cursor: pointer;

  &:hover {
    background: var(--ds-color-action-hover);
  }
  &:active {
    background: var(--ds-color-action-active);
  }
  &:focus-visible {
    outline: 2px solid var(--ds-color-focus);
    outline-offset: 2px;
  }
`;

export type ButtonProps = React.ComponentProps<typeof BaseButton>;

export function Button(props: ButtonProps) {
  return <StyledButton {...props} />;
}
