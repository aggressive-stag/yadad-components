import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Button } from "./Button.js";

afterEach(cleanup);

const base = { label: "Save", type: "button", variant: "primary", disabled: false } as const;

describe("Button tone (the prop the engine's action confirm sends, RFC 0007)", () => {
  it("renders data-tone=danger when tone=danger", () => {
    const { container } = render(<Button {...base} tone="danger" />);
    expect(container.querySelector("button")?.getAttribute("data-tone")).toBe("danger");
  });

  it("renders no data-tone attribute when tone is absent", () => {
    const { container } = render(<Button {...base} />);
    expect(container.querySelector("button")?.hasAttribute("data-tone")).toBe(false);
  });

  it("renders data-tone=neutral when the engine sends it explicitly", () => {
    const { container } = render(<Button {...base} tone="neutral" />);
    expect(container.querySelector("button")?.getAttribute("data-tone")).toBe("neutral");
  });
});

describe("Button pressed (the saved-filter chip toggle, RFC 0009 item 5)", () => {
  it("marks the pressed chip for styling and assistive tech", () => {
    const { container } = render(<Button {...base} variant="secondary" pressed />);
    const button = container.querySelector("button")!;
    expect(button.getAttribute("data-pressed")).toBe("true");
    expect(button.getAttribute("aria-pressed")).toBe("true");
  });

  it("leaves an unpressed chip unmarked but announced", () => {
    const { container } = render(<Button {...base} variant="secondary" pressed={false} />);
    const button = container.querySelector("button")!;
    expect(button.hasAttribute("data-pressed")).toBe(false);
    expect(button.getAttribute("aria-pressed")).toBe("false");
  });

  it("a plain push button carries neither attribute (no stray aria-pressed)", () => {
    const { container } = render(<Button {...base} />);
    const button = container.querySelector("button")!;
    expect(button.hasAttribute("data-pressed")).toBe(false);
    expect(button.hasAttribute("aria-pressed")).toBe(false);
  });
});

describe("Button text (RFC 0013 item 2: a row action's fixed label, still named for its record)", () => {
  const button = (container: HTMLElement) => container.querySelector("button")!;

  it("draws the text and keeps the label as the accessible name", () => {
    const { container } = render(<Button {...base} label="Log sets — Squat" text="Log sets" />);
    expect(button(container).textContent).toBe("Log sets");
    expect(button(container).getAttribute("aria-label")).toBe("Log sets — Squat");
  });

  it("draws the label, with no aria-label, when there is no text", () => {
    const { container } = render(<Button {...base} />);
    expect(button(container).textContent).toBe("Save");
    expect(button(container).hasAttribute("aria-label")).toBe(false);
  });

  it("adds no aria-label when text and label are the same", () => {
    const { container } = render(<Button {...base} text="Save" />);
    expect(button(container).hasAttribute("aria-label")).toBe(false);
  });

  it("accepts a name that holds the text in another case (WCAG 2.5.3 ignores case)", () => {
    const { container } = render(<Button {...base} label="LOG sets — Squat" text="Log sets" />);
    expect(button(container).textContent).toBe("Log sets");
    expect(button(container).getAttribute("aria-label")).toBe("LOG sets — Squat");
  });

  it.each(["Open", "", "  "])("draws the whole label instead of a text the name does not contain (%j)", (text) => {
    const { container } = render(<Button {...base} label="Log sets — Squat" text={text} />);
    expect(button(container).textContent).toBe("Log sets — Squat");
    expect(button(container).hasAttribute("aria-label")).toBe(false);
  });
});
