import type { ButtonProps } from "@yadad/core";
import type { ReactNode } from "react";

/** `text` is core 0.23.0's; spelled out here so that the set still type-checks against an older core. */
type Props = ButtonProps & { readonly text?: string };

/** The shorter text to draw, only if the accessible name holds it (WCAG 2.5.3, which ignores case). */
function visibleText(label: string, text: string | undefined): string | undefined {
  const short = text?.trim();
  return short && label.toLowerCase().includes(short.toLowerCase()) ? short : undefined;
}

/** A native button in a primary or secondary style, in a neutral or danger tone. `pressed` (RFC 0009 item 5, the saved-filter chip) marks a toggle: it draws the selected look and announces `aria-pressed`; absent, a plain push button. `text` (RFC 0013 item 2) is drawn in place of `label`, which stays the accessible name. */
export function Button({ label, text, type, variant, tone, disabled, pressed, onPress }: Props): ReactNode {
  const short = visibleText(label, text);
  const name = short === undefined || short === label ? {} : { "aria-label": label };
  return (
    <button type={type} data-yadad="button" data-part="root" data-variant={variant} data-tone={tone} data-pressed={pressed === true ? "true" : undefined} disabled={disabled} {...(pressed === undefined ? {} : { "aria-pressed": pressed })} onClick={onPress} {...name}>
      {short ?? label}
    </button>
  );
}
