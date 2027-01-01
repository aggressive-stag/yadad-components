/**
 * The yadad base component set, every component in every state.
 *
 * All data is shaped exactly like the @yadad/testing contract fixtures (the
 * contract-kit entry is test-runner code and cannot be loaded in a browser
 * page; see gallery/src/fixtures.ts) and uses the contract types from
 * @yadad/core. Every component is rendered through baseRegistry, the same
 * way a host would. Each state gets a heading and a stable anchor id so a
 * check can link to it.
 */
import { darkTheme, lightTheme, themeToCss, type Theme } from "@yadad/theme";
import { optionValue } from "@yadad/core";
import type { BoardCard, BoardColumn, CalendarDayProps, CalendarEntry, CalendarMode, DocumentError, FieldDisplayExtras, FieldDisplayProps, FieldInputExtras, FieldInputProps, FieldType, FieldValueTypes, NumberField, SelectField } from "@yadad/core";
import { useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { baseRegistry } from "../../registry/base.js";
import { DatetimeDisplay } from "../../sets/base/datetime/v1/index.js";
import {
  CALENDAR_TODAY,
  calendarDays,
  calendarFixtureEntries,
  calendarLegend,
  calendarReferenceEntries,
  calendarReferenceLegend,
  calendarWeekdays,
  invalidError,
  monthGridDates,
  monthTitle,
  manyReferenceOptions,
  pagerProps,
  pagerTableRows,
  referenceOptions,
  requiredError,
  seriesMonthLine,
  seriesNumbered,
  seriesShortWeeks,
  seriesSingleGroup,
  seriesWeekGroups,
  seriesWeekLine,
  seriesWideRange,
  STRESS_LABEL_120,
  STRESS_WORD_40,
  stressChips,
  stressReferenceOptions,
  stressSeriesGroups,
  stressTableRows,
  stressTags,
  samples,
  weekGridDates,
  weekTitle,
} from "./fixtures.js";
import { OpenControlsStates } from "./OpenControls.js";
import { RealScreensStates } from "./RealScreens.js";
import "./gallery.css";

const { FieldFrame, Section, Button, Table, ErrorSummary, Tabs, Panel, Calendar: CalendarMaybe, Board: BoardMaybe, Dialog: DialogMaybe } = baseRegistry.layout;
const Count = baseRegistry.widgets.count;
const SeriesMaybe = baseRegistry.widgets.series;
if (!CalendarMaybe) throw new Error("layout.Calendar missing from baseRegistry");
const Calendar = CalendarMaybe;
if (!SeriesMaybe) throw new Error("widgets.series missing from baseRegistry");
const Series = SeriesMaybe;
if (!BoardMaybe) throw new Error("layout.Board missing from baseRegistry");
const Board = BoardMaybe;
if (!DialogMaybe) throw new Error("layout.Dialog missing from baseRegistry");
const Dialog = DialogMaybe;
// Direct import for the static demo state: modal={false} is a demo/print
// affordance outside the registry's DialogProps contract (same pattern as
// the datetime display's text prop).
import { Dialog as DialogComponent } from "../../sets/base/dialog/v1/index.js";
import { Board as BoardComponent } from "../../sets/base/board/v1/index.js";
// The 15e loading prop is a set-level extension (no `layout.Table` contract
// change without an engine card), so the skeleton state imports the real
// component instead of the registry slot, the way DialogComponent does.
import { Table as TableComponent } from "../../sets/base/table/v1/index.js";
import { Pager, TablePager } from "../../sets/base/pager/v1/index.js";
import { Chip, ChipRow } from "../../sets/base/composer/v1/index.js";
import { BooleanInput } from "../../sets/base/boolean/v1/index.js";
import { Check } from "../../sets/internal/check/v1/index.js";
const TextEntry = baseRegistry.fields.text;

/**
 * The "stress" theme: a deliberately different dark token set, defined here
 * on purpose. If a component followed the engine's dark theme instead of the
 * tokens, it would not pick up these values. The "dark" option is the
 * engine's own darkTheme, which is what hosts actually get.
 */
export const galleryDarkTheme: Theme = {
  "color-text": "#e8f0e8",
  "color-text-muted": "#93b393",
  "color-background": "#0d1a0d",
  "color-surface": "#16241a",
  "color-border": "#4a7a5a",
  "color-accent": "#5ce27a",
  "color-danger": "#ff6b57",
  "color-category-0": darkTheme["color-category-0"],
  "color-category-1": darkTheme["color-category-1"],
  "color-category-2": darkTheme["color-category-2"],
  "color-category-3": darkTheme["color-category-3"],
  "color-category-4": darkTheme["color-category-4"],
  "color-category-5": darkTheme["color-category-5"],
  "color-category-6": darkTheme["color-category-6"],
  "color-category-7": darkTheme["color-category-7"],
  "space-1": "0.25rem",
  "space-2": "0.5rem",
  "space-3": "0.75rem",
  "space-4": "1rem",
  "radius-sm": "0.125rem",
  "radius-md": "0.75rem",
  "font-family": "Georgia, serif",
  "font-size-sm": "0.8125rem",
  "font-size-md": "1.0625rem",
  "focus-ring-width": "4px",
  "shadow-sm": "0 0 0 1px #5ce27a",
  "shadow-md": "0 0 12px #5ce27a",
};

/**
 * A third, clearly different look — the card 5 proof that THEMING.md is
 * sufficient to restyle the whole set. It is built ONLY from names the
 * reference documents: theme tokens (via themeToCss, below) and
 * per-component variables plus data-part selectors. No component CSS, no
 * new variables, no knowledge of a component's internals.
 */
export const galleryBrandTheme: Theme = {
  "color-text": "#241a35",
  "color-text-muted": "#6b5f82",
  "color-background": "#fff6ec",
  "color-surface": "#f1e6ff",
  "color-border": "#3d2c63",
  "color-accent": "#8a2be2",
  "color-danger": "#c2261c",
  "color-category-0": lightTheme["color-category-0"],
  "color-category-1": lightTheme["color-category-1"],
  "color-category-2": lightTheme["color-category-2"],
  "color-category-3": lightTheme["color-category-3"],
  "color-category-4": lightTheme["color-category-4"],
  "color-category-5": lightTheme["color-category-5"],
  "color-category-6": lightTheme["color-category-6"],
  "color-category-7": lightTheme["color-category-7"],
  "space-1": "0.25rem",
  "space-2": "0.5rem",
  "space-3": "0.75rem",
  "space-4": "1rem",
  "radius-sm": "0.9rem",
  "radius-md": "1.6rem",
  "font-family": "\"Trebuchet MS\", Verdana, sans-serif",
  "font-size-sm": "0.9375rem",
  "font-size-md": "1.125rem",
  "focus-ring-width": "5px",
  "shadow-sm": "3px 3px 0 #3d2c63",
  "shadow-md": "6px 6px 0 #3d2c63",
};

/**
 * Brand look, layer 2: per-component variables and one data-part rule, every
 * name taken verbatim from THEMING.md. (Unlayered, so it wins over
 * @layer yadad.components — the layer rule the reference documents.)
 */
const brandOverridesCss = `
[data-yadad="button"][data-part="root"] {
  --yadad-button-radius: 999px;
  --yadad-button-border: transparent;
  font-weight: 700;
}
[data-yadad="button"][data-part="root"][data-variant="secondary"] {
  --yadad-button-secondary-color: var(--yadad-color-background);
  --yadad-button-secondary-background: var(--yadad-color-border);
}
[data-yadad="panel"], [data-yadad="section"] {
  --yadad-panel-border: var(--yadad-color-border);
  --yadad-section-border: var(--yadad-color-border);
}
/* nested parts use the descendant form (the marker is on the component root) */
[data-yadad="table"] [data-part="header"] {
  --yadad-table-header-background: var(--yadad-color-accent);
  color: var(--yadad-color-background);
}
[data-yadad="tabs"] {
  --yadad-tabs-indicator: var(--yadad-color-danger);
  --yadad-tabs-selected-color: var(--yadad-color-accent);
}
[data-yadad="error-summary"] {
  --yadad-error-summary-bar: var(--yadad-color-accent);
  --yadad-error-summary-background: var(--yadad-color-surface);
}
[data-yadad="count"] [data-part="value"] {
  color: var(--yadad-color-accent);
  font-weight: 700;
}
`;

const THEMES: Record<"light" | "dark" | "stress" | "brand", Theme> = {
  light: lightTheme,
  dark: darkTheme,
  stress: galleryDarkTheme,
  brand: galleryBrandTheme,
};

const state = (id: string, title: string, children: ReactNode): ReactNode => (
  <div className="state" id={id}>
    <h3>{title}</h3>
    {children}
  </div>
);

/**
 * Renders a component with its props. The compiler cannot check JSX on a
 * generic component type, so this calls it inside its own render, which is the
 * same thing for React.
 */
function Host<P>({ component, props }: { component: (props: P) => ReactNode; props: P }): ReactNode {
  return component(props);
}

/** FieldFrame + the type's Input, exactly as the contract kit renders it. */
function Field<K extends FieldType>({
  type,
  value,
  errors,
  idPrefix,
  extras,
}: {
  type: K;
  value: FieldValueTypes[K] | undefined;
  errors?: readonly DocumentError[];
  idPrefix: string;
  /** Overrides the sample's extra Input props (e.g. a reference picker that is still loading). */
  extras?: FieldInputExtras[K];
}): ReactNode {
  const sample = samples[type];
  const { field } = sample;
  const entry = baseRegistry.fields[type];
  // A reference picker keeps its picked value so typing and picking can be tried by hand; a tags
  // field keeps its chips so Enter-add, chip-remove and Backspace-remove can be tried by hand
  // (card 23a's keyboard-only check drives the real component, so it needs real state).
  // Every other state is static.
  const [picked, setPicked] = useState(value);
  // The datetime entry is optional until the reference set ships it (RFC 0007); the
  // gallery only renders types it has wired, so this is an invariant, not a state.
  if (entry === undefined) return <p>not wired: {type}</p>;
  const inputId = idPrefix;
  const errorId = `${inputId}-errors`;
  return (
    <FieldFrame inputId={inputId} errorId={errorId} label={field.label} required={field.required === true} errors={errors ?? []}>
      <Host
        component={entry.Input as unknown as (props: FieldInputProps<K>) => ReactNode}
        props={Object.assign(
          {},
          {
            inputId,
            field,
            value: type === "reference" || type === "tags" ? picked : value,
            onChange:
              type === "reference" || type === "tags"
                ? (v: FieldValueTypes[K] | undefined) => setPicked(v)
                : () => {},
            invalid: errors !== undefined && errors.length > 0,
            ...(errors && errors.length > 0 ? { describedBy: errorId } : {}),
          },
          extras ?? sample.inputExtras,
        )}
      />
    </FieldFrame>
  );
}

function applyTextScale(scale: "100" | "200"): void {
  if (scale === "200") {
    document.documentElement.dataset.textScale = "200";
  } else {
    delete document.documentElement.dataset.textScale;
  }
}

function FieldGroup<K extends FieldType>({ type }: { type: K }): ReactNode {
  const sample = samples[type];
  const { field, value } = sample;
  const entry = baseRegistry.fields[type];
  // The datetime entry is optional until the reference set ships it (RFC 0007); the
  // gallery only renders types it has wired, so this is an invariant, not a state.
  if (entry === undefined) return <p>not wired: {type}</p>;
  const errors: readonly DocumentError[] =
    type === "boolean" || type === "number"
      ? [invalidError(`/${field.id}`, type === "number" ? "Weight must be a multiple of 2.5." : "This value is not allowed.")]
      : [requiredError(`/${field.id}`)];
  // The gallery plays the renderer: the datetime Input receives the local
  // value instantToLocal would produce (the gallery views in UTC, the engine's
  // viewStates default), not the stored canonical instant — a native
  // datetime-local control rejects the "…sssZ" form (RFC 0007).
  const inputValue = (type === "datetime" && typeof value === "string" ? value.slice(0, 16) : value) as FieldValueTypes[K] | undefined;
  return (
    <section id={`group-${type}`}>
      <h2>{type}</h2>
      {state(`${type}-empty`, "empty", <Field type={type} value={undefined} idPrefix={`g-${type}-empty`} />)}
      {state(`${type}-filled`, "filled", <Field type={type} value={inputValue} idPrefix={`g-${type}-filled`} />)}
      {state(`${type}-required`, "required (no value)", <Field type={type} value={undefined} idPrefix={`g-${type}-required`} />)}
      {state(`${type}-invalid`, "invalid, with an error message", <Field type={type} value={inputValue} errors={errors} idPrefix={`g-${type}-invalid`} />)}
      {state(`${type}-display-value`, "display: value", <Host component={entry.Display as (props: FieldDisplayProps<K>) => ReactNode} props={Object.assign({}, { field, value }, sample.displayExtras)} />)}
      {state(`${type}-display-empty`, "display: no value", <Host component={entry.Display as (props: FieldDisplayProps<K>) => ReactNode} props={Object.assign({}, { field, value: undefined }, sample.displayExtras)} />)}
      <p className="note">The contract's InputProps has no disabled state, so none is shown.</p>
    </section>
  );
}

function Framed({ id, label, children }: { id: string; label: string; children: ReactNode }): ReactNode {
  return (
    <FieldFrame inputId={id} errorId={`${id}-errors`} label={label} required={false} errors={[]}>
      {children}
    </FieldFrame>
  );
}

/** The number field's stepper states: live (real state, try hold-to-repeat), at its bounds, no step, read-only, and in a table cell (no steppers there). */
function NumberStates(): ReactNode {
  const { field } = samples.number;
  const Input = baseRegistry.fields.number.Input;
  const [live, setLive] = useState<number | undefined>(7.5);
  const [empty, setEmpty] = useState<number | undefined>(undefined);
  const bounded: typeof field = { ...field, max: 10 };
  const common = { invalid: false, onChange: () => {} } as const;
  return (
    <section id="group-number-steppers">
      <h2>number: steppers</h2>
      {state("number-steppers-live", "live: step 2.5, min 0 (hold a button to repeat; type to edit)", <Framed id="g-number-live" label={field.label}><Input inputId="g-number-live" field={field} value={live} invalid={false} onChange={setLive} /></Framed>)}
      {state("number-steppers-empty", "live, empty: + starts from min", <Framed id="g-number-live-empty" label={field.label}><Input inputId="g-number-live-empty" field={field} value={empty} invalid={false} onChange={setEmpty} /></Framed>)}
      {state("number-steppers-min", "at min (the - button is dimmed but keeps focus)", <Framed id="g-number-min" label={field.label}><Input inputId="g-number-min" field={field} value={0} {...common} /></Framed>)}
      {state("number-steppers-max", "at max", <Framed id="g-number-max" label={bounded.label}><Input inputId="g-number-max" field={bounded} value={10} {...common} /></Framed>)}
      {state("number-steppers-no-step", "no step: no buttons", <Framed id="g-number-nostep" label={{ id: "weight", type: "number", label: "Weight", unit: "kg" }.label}><Input inputId="g-number-nostep" field={{ id: "weight", type: "number", label: "Weight", unit: "kg" }} value={102.5} {...common} /></Framed>)}
      {state("number-steppers-readonly", "read-only: no buttons", <Framed id="g-number-ro" label={{ ...field, readOnly: true }.label}><Input inputId="g-number-ro" field={{ ...field, readOnly: true }} value={102.5} {...common} /></Framed>)}
      {state("number-steppers-cell", "in a table cell (named by its column header): no buttons", <div style={{ inlineSize: "7rem" }}><span id="g-number-col" hidden>Weight</span><Input inputId="g-number-cell" field={field} value={102.5} labelledBy="g-number-col" {...common} /></div>)}
    </section>
  );
}

/** The gallery's own small duration parse and format, for the demo below; the engine's are @yadad/runtime's parseNumberText and numberInputText. */
function durationText(seconds: number): string {
  const pad = (n: number): string => String(n).padStart(2, "0");
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}
function parseDuration(text: string): number | undefined {
  const m = /^(\d+):([0-5]\d)(?::([0-5]\d))?$/.exec(text.trim());
  if (m === null) return undefined;
  const [, a, b, c] = m;
  return c === undefined ? Number(a) * 60 + Number(b) : Number(a) * 3600 + Number(b) * 60 + Number(c);
}

/** RFC 0013 items 7 and 17 (card 53): a number written by hand, and buttons that move by an increment. */
function NumberTextStates(): ReactNode {
  const Input = baseRegistry.fields.number.Input;
  const duration: NumberField = { id: "duration_s", type: "number", label: "Time", min: 0, step: 1, format: { duration: "seconds" } };
  const [value, setValue] = useState<number | undefined>(1335);
  const [text, setText] = useState("22:15");
  const [refused, setRefused] = useState(false);
  const onText = (next: string): void => {
    setText(next);
    if (next.trim() === "") { setValue(undefined); setRefused(false); return; }
    const n = parseDuration(next);
    if (n === undefined) { setValue(undefined); setRefused(true); return; } // refused: the number is undefined, the text stays
    setValue(n); setRefused(false);
  };
  const onChange = (next: number | undefined): void => {
    setValue(next);
    setText(next === undefined ? "" : durationText(next));
    setRefused(false);
  };
  const weight: NumberField = { id: "weight", type: "number", label: "Weight", min: 0, step: 0.5, unit: "kg" };
  const [w, setW] = useState<number | undefined>(100);
  return (
    <section id="group-number-text">
      <h2>number: written by hand, and by the increment</h2>
      {state("number-text-duration", "a duration: type 22:15, the buttons move it by 15 s", <FieldFrame inputId="g-number-duration" errorId="g-number-duration-errors" label={duration.label} required={false} errors={refused ? [invalidError("/duration_s", "Write minutes and seconds, like 1:30.")] : []}><Input inputId="g-number-duration" field={duration} value={value} text={text} invalid={refused} {...(refused ? { describedBy: "g-number-duration-errors" } : {})} onText={onText} onChange={onChange} increment={15} /></FieldFrame>)}
      {state("number-text-refused", "refused text stays with its error; + and − do not throw it away", <FieldFrame inputId="g-number-refused" errorId="g-number-refused-errors" label={duration.label} required={false} errors={[invalidError("/duration_s", "Write minutes and seconds, like 1:30.")]}><Input inputId="g-number-refused" field={duration} value={undefined} text="90" invalid describedBy="g-number-refused-errors" onText={() => {}} onChange={() => {}} increment={15} /></FieldFrame>)}
      {state("number-increment-weight", "a weight: the buttons move it by 5, the box keeps step 0.5", <Framed id="g-number-inc" label={weight.label}><Input inputId="g-number-inc" field={weight} value={w} invalid={false} onChange={setW} increment={5} /></Framed>)}
    </section>
  );
}

/** The states only a reference has: options still loading, failed, empty or cut short; a value outside the options; labels that did not resolve. */
function ReferenceStates(): ReactNode {
  const { field, value } = samples.reference;
  const Display = baseRegistry.fields.reference.Display;
  return (
    <section id="group-reference-states">
      <h2>reference: option and label states</h2>
      {state("reference-loading", "options loading", <Field type="reference" value={undefined} idPrefix="g-reference-loading" extras={{ options: { status: "loading" } }} />)}
      {state("reference-error", "options failed to load", <Field type="reference" value={undefined} idPrefix="g-reference-error" extras={{ options: { status: "error", message: "The server is unreachable." } }} />)}
      {state("reference-no-options", "no records to choose from", <Field type="reference" value={undefined} idPrefix="g-reference-none" extras={{ options: { status: "ready", options: [], more: false } }} />)}
      {state("reference-more", "more records than listed", <Field type="reference" value={value} idPrefix="g-reference-more" extras={{ options: { status: "ready", options: referenceOptions, more: true } }} />)}
      {state("reference-outside-options", "value not among the options (shows its label)", <Field type="reference" value="e99" idPrefix="g-reference-outside" extras={{ options: { status: "ready", options: referenceOptions, more: true }, valueLabel: "Zercher squat" }} />)}
      {state("reference-combobox", "40 records: type to filter, one picked", <Field type="reference" value="e2" idPrefix="g-reference-combobox" extras={{ options: { status: "ready", options: manyReferenceOptions, more: false } }} />)}
      {state("reference-combobox-more", "40 records, more than listed", <Field type="reference" value="e99" idPrefix="g-reference-combobox-more" extras={{ options: { status: "ready", options: manyReferenceOptions, more: true }, valueLabel: "Zercher squat" }} />)}
      {state("reference-display-loading", "display: label loading (raw id)", <Display field={field} value="e99" label="e99" status="loading" />)}
      {state("reference-display-missing", "display: record deleted", <Display field={field} value="e99" label="Unknown" status="missing" />)}
      {state("reference-display-colour", "display: colorFrom colour from the vocabulary (dot beside the label)", <Display field={field} value="e1" label={referenceOptions[0]?.label ?? ""} status="found" color="#d13438" />)}
      {state("reference-display-colour-outside", "display: colour outside the vocabulary (no dot)", <Display field={field} value="e1" label={referenceOptions[0]?.label ?? ""} status="found" color="#123456" />)}
      {state("reference-display-long", "display: long label", <Display field={field} value="e4" label={referenceOptions[3]?.label ?? ""} status="found" />)}
    </section>
  );
}

/** A text input with a 10-character limit and real state, so typing past it can be tried by hand and by gallery/check/text-maxlength.ts. */
function TextMaxLengthStates(): ReactNode {
  const { field } = samples.text;
  const Input = baseRegistry.fields.text.Input;
  const Display = baseRegistry.fields.text.Display;
  const [value, setValue] = useState<string | undefined>(undefined);
  const [area, setArea] = useState<string | undefined>(undefined);
  return (
    <section id="group-text-maxlength">
      <h2>text: maxLength</h2>
      {state("text-maxlength", "input: maxLength 10, the browser stops typing at the limit", <Input inputId="g-text-maxlength" field={{ ...field, maxLength: 10 }} value={value} onChange={setValue} invalid={false} />)}
      {state("text-placeholder", "input: a quick filter's placeholder hints at a substring match (RFC 0010 item 5)", <Input inputId="g-text-placeholder" field={field} value={undefined} onChange={() => {}} invalid={false} placeholder="Contains..." />)}
      {state("text-multiline", "input: multiline textarea, maxLength 4000", <Input inputId="g-text-multiline" field={{ ...field, multiline: true, maxLength: 4000 }} value={area} onChange={setArea} invalid={false} />)}
      {state("text-multiline-invalid", "input: multiline, invalid", <Input inputId="g-text-multiline-invalid" field={{ ...field, multiline: true }} value={"Line one\nLine two"} onChange={() => {}} invalid />)}
      {state("text-multiline-display", "display: multiline keeps line breaks", <Display field={{ ...field, multiline: true }} value={"First line\nSecond line\n\nAfter a blank line"} />)}
    </section>
  );
}

/** The states only a text field has: the word diff of a compare column (RFC 0007). */
function TextDiffStates(): ReactNode {
  const { field } = samples.text;
  const Display = baseRegistry.fields.text.Display;
  const longRun = "The longest diff run in the gallery, long enough that the marks must wrap inside the cell instead of pushing the page sideways.";
  return (
    <section id="group-text-diff">
      <h2>text: word diff (compare column)</h2>
      {state("text-diff-short", "display: short diff (removed + added runs)", <Display field={field} value="Ada Lovelace" diff={[{ kind: "removed", text: "Alice " }, { kind: "same", text: "Ada " }, { kind: "added", text: "Lovelace" }]} />)}
      {state("text-diff-long", "display: long runs wrap", <Display field={field} value={longRun} diff={[{ kind: "removed", text: `Short. ${longRun.slice(0, 60)} ` }, { kind: "added", text: longRun }]} />)}
      {state("text-diff-identical", "display: identical texts (all same)", <Display field={field} value="Ada" diff={[{ kind: "same", text: "Ada" }]} />)}
      {state("text-diff-empty", "display: empty texts", <Display field={field} value={undefined} diff={[{ kind: "removed", text: "" }, { kind: "added", text: "" }]} />)}
    </section>
  );
}

/** The state only a datetime has: the Display showing the text the renderer formatted for the viewer's zone (RFC 0007). */
function DatetimeStates(): ReactNode {
  const { field, value } = samples.datetime;
  return (
    <section id="group-datetime-text">
      <h2>datetime: formatted display</h2>
      {state("datetime-display-text", "display: renderer-formatted text (the stored UTC instant stays in dateTime)", <DatetimeDisplay field={field} value={value} text="Oct 4, 2026, 7:30 AM" />)}
    </section>
  );
}

/** The states only tags has: one chip, and many long chips wrapping (checked at 320px by the phone checks). */
function TagsStates(): ReactNode {
  const { field } = samples.tags;
  const entry = baseRegistry.fields.tags;
  if (entry === undefined) return <p>not wired: tags</p>;
  const Display = entry.Display;
  return (
    <section id="group-tags-states">
      <h2>tags: chip counts</h2>
      {state("tags-display-one", "display: one chip", <Display field={field} value={["squat"]} />)}
      {state("tags-display-many", "display: many long chips (wraps at 320px)", <Display field={field} value={["squat", "bench press", "deadlift", "overhead press, strict, from the rack", "5x5 @ 100 kg", "accessory work", "feet elevated"]} />)}
    </section>
  );
}

/**
 * Card 31c: the three consumers side by side — calendar `done`, board `done`,
 * boolean field — under one `--yadad-check-*` surface (here the circle look
 * on the whole row). They must render the same box for the same values;
 * `gallery/check/check-consumers.ts` measures exactly that (the two 22px
 * boxes agree to 0.01px; the boolean keeps its documented thumb-sized
 * --yadad-boolean-size default).
 */
function CheckConsumers(): ReactNode {
  const [calDone, setCalDone] = useState(true);
  const [boardDone, setBoardDone] = useState(false);
  const [flag, setFlag] = useState(true);
  const entry: CalendarEntry<ReactNode> = {
    id: "c1",
    label: "Pull day",
    content: <span>Pull day</span>,
    movable: false,
    pending: false,
    done: { checked: calDone, disabled: false, toggle: () => setCalDone((v) => !v) },
  };
  const day: CalendarDayProps<ReactNode> = {
    date: CALENDAR_TODAY,
    dayOfMonth: 16,
    weekday: 5,
    label: "Friday 16 October 2026",
    inMonth: true,
    isToday: true,
    entries: [entry],
  };
  const card: BoardCard<ReactNode> = {
    ...boardCard(1, "Rows 3x5"),
    done: { checked: boardDone, disabled: false, toggle: () => setBoardDone((v) => !v) },
  };
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1rem", ["--yadad-check-radius" as string]: "50%" }}>
      <Calendar
        label="Check consumers calendar"
        title="October 2026"
        mode="week"
        modes={[{ mode: "week", label: "Week" }]}
        weekdays={calendarWeekdays}
        days={[day]}
        legend={[]}
        loading={false}
        onModeChange={() => {}}
        onPrevious={() => {}}
        onNext={() => {}}
        onToday={() => {}}
      />
      <Board
        label="Check consumers board"
        groupChoices={[{ field: "status", label: "Status" }]}
        groupField="status"
        columns={[boardColumn("v:todo", "To do", [card])]}
        loading={false}
        onGroupBy={() => undefined}
        onOpenCard={() => undefined}
      />
      <label style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem" }}>
        <BooleanInput
          inputId="g-check-consumers-flag"
          field={{ id: "flag", type: "boolean", label: "Flagged" } as never}
          value={flag}
          onChange={(v) => setFlag(v === true)}
          invalid={false}
        />
        Boolean field (keeps its thumb-sized --yadad-boolean-size default)
      </label>
    </div>
  );
}

/**
 * The `Check` primitive's own story (card 31b / plan M01): the square (the
 * default radius) and the circle (`--yadad-check-radius: 50%`, the SPA's
 * look), each unchecked, checked and locked. The theme buttons above cover
 * light/dark; the forced-colours path is gallery/check/contrast.ts (Path B
 * asserts check.css's @media block, Path A measures it emulated). Proves one
 * `--yadad-check-*` surface paints every completion box in the set.
 */
function CheckStates(): ReactNode {
  const [square, setSquare] = useState(true);
  const [circle, setCircle] = useState(false);
  return (
    <div style={{ display: "flex", gap: "2rem", flexWrap: "wrap" }}>
      <label style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem" }}>
        <Check data-testid="check-square" checked={square} onChange={(e) => setSquare(e.target.checked)} aria-label="Square check (default radius)" />
        Square (default radius)
      </label>
      <label style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem", ["--yadad-check-radius" as string]: "50%" }}>
        <Check data-testid="check-circle" checked={circle} onChange={(e) => setCircle(e.target.checked)} aria-label="Circle check (SPA radius)" />
        Circle (--yadad-check-radius: 50%)
      </label>
      <label style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem" }}>
        <Check data-testid="check-locked" checked={false} disabled onChange={() => {}} aria-label="Locked check" />
        Locked
      </label>
    </div>
  );
}

/**
 * RFC 0008 items 5–6 (card 23b): options as objects — `label ?? value` in the
 * picker and the display, the documented 8-colour vocabulary as a dot (and an
 * out-of-vocabulary colour painting none), and the FormItem.label override the
 * renderer passes as the frame label (display-only; nothing writes it back).
 */
function SelectStates(): ReactNode {
  const entry = baseRegistry.fields.select;
  if (entry === undefined) return <p>not wired: select</p>;
  const Display = entry.Display;
  const coloured: SelectField = {
    id: "list",
    type: "select",
    label: "List",
    options: {
      source: "static",
      values: [
        { value: "#464EA9", label: "Home", color: "#464EA9" },
        { value: "#D13438", label: "Work", color: "#D13438" },
        { value: "#F7630C", label: "Gym", color: "#F7630C" },
        { value: "#FFB900", label: "Reading", color: "#FFB900" },
        { value: "#107C10", label: "Garden", color: "#107C10" },
        { value: "#038387", label: "Side project", color: "#038387" },
        { value: "#8764B8", label: "Music", color: "#8764B8" },
        { value: "#C239B3", label: "Trips", color: "#C239B3" },
      ],
    },
  };
  const outside: SelectField = {
    id: "tone",
    type: "select",
    label: "Tone",
    options: { source: "static", values: [{ value: "hot", label: "Hot", color: "#123456" }, { value: "cold", label: "Cold" }] },
  };
  return (
    <section id="group-select-states">
      <h2>select: labels, colours, form-item label</h2>
      {state("select-options-labelled", "options with labels (picker shows label, not value)", <FieldFrame inputId="g-select-labelled" errorId="g-select-labelled-errors" label="List" required={false} errors={[]}><Host component={entry.Input as unknown as (props: FieldInputProps<"select">) => ReactNode} props={{ inputId: "g-select-labelled", field: coloured, value: "#D13438", onChange: () => {}, invalid: false }} /></FieldFrame>)}
      {state("select-quick-filter", "reference quick filter: the select slot fed with reference choices (labels from another entity)", <FieldFrame inputId="g-select-quick" errorId="g-select-quick-errors" label="Exercise" required={false} errors={[]}><Host component={entry.Input as unknown as (props: FieldInputProps<"select">) => ReactNode} props={{ inputId: "g-select-quick", field: { id: "exercise", type: "select", label: "Exercise", options: { source: "static", values: referenceOptions.map((o) => ({ value: o.id, label: o.label })) } } as SelectField, value: "e4", onChange: () => {}, invalid: false }} /></FieldFrame>)}
      {state("select-display-labelled", "display: label plus the vocabulary dot", <Display field={coloured} value="#D13438" />)}
      {state("select-display-all-colours", "display: the full vocabulary", <span style={{ display: "flex", flexDirection: "column", gap: "0.25rem" }}>{coloured.options.values.map((o) => <Display key={optionValue(o)} field={coloured} value={optionValue(o)} />)}</span>)}
      {state("select-display-no-dot", "display: colour outside the vocabulary paints no dot", <Display field={outside} value="hot" />)}
      {state("select-display-plain-value", "display: a value no option carries (kept as-is)", <Display field={coloured} value="#ABCDEF" />)}
      {state("select-formitem-label", "form-item label override (renderer: item.label ?? field.label)", <FieldFrame inputId="g-select-formitem" errorId="g-select-formitem-errors" label="Important" required={false} errors={[]}><Host component={entry.Input as unknown as (props: FieldInputProps<"select">) => ReactNode} props={{ inputId: "g-select-formitem", field: { ...coloured, id: "flag" }, value: "#8764B8", onChange: () => {}, invalid: false }} /></FieldFrame>)}
    </section>
  );
}

/**
 * The `layout.Pager` registry component (card 23c, RFC 0008 item 11): a table
 * long enough to page, the registry pager under it, current-page marker,
 * disabled ends, and a 320px check — the pager must not overflow.
 */
function PagerRegistryStates(): ReactNode {
  // headerIds carry the state prefix: two tables on one page must not share
  // them (the freeze test fails the page on any duplicate id).
  const columns = (idPrefix: string) => [
    { id: "day", headerId: `${idPrefix}-col-day`, label: "Day", sortable: false },
    { id: "weight", headerId: `${idPrefix}-col-weight`, label: "Weight", sortable: false },
    { id: "note", headerId: `${idPrefix}-col-note`, label: "Note", sortable: false },
  ];
  return (
    <>
      {state("pager-registry-middle", "registry pager: a paged table, middle page (aria-current, both ends live)", <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}><TableComponent caption="Sessions (page 3 of 5)" columns={columns("g-regpager-mid")} rows={pagerTableRows(3, 5)} onSort={() => {}} empty="No sessions" /><TablePager {...pagerProps(3, 5)} /></div>)}
      {state("pager-registry-ends", "registry pager: first page disables Previous, last disables Next", <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}><TablePager {...{ ...pagerProps(1, 5), label: "Sessions pages (first)" }} /><TablePager {...{ ...pagerProps(5, 5), label: "Sessions pages (last)" }} /></div>)}
      {state("pager-registry-cursor", "registry pager: cursor mode (no total) reads “Page 4”", <TablePager label="Sessions pages" hasPrevious hasNext page={4} onPrevious={() => {}} onNext={() => {}} />)}
      {state("pager-registry-phone", "phone frame (390px container, 320px content): the pager does not overflow", <div className="phone-frame" style={{ inlineSize: "320px" }}><div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}><TableComponent caption="Sessions (phone)" columns={columns("g-regpager-ph")} rows={pagerTableRows(2, 5)} onSort={() => {}} empty="No sessions" /><TablePager {...pagerProps(2, 5)} /></div></div>)}
    </>
  );
}

/**
 * Card 23d (RFC 0009 items 3–5): the saved-filter chip row, the batch
 * composer's repeat-row chrome, and the checklist. Chip/ChipRow draw the
 * renderer's exact markup; the batch rows and checklist reproduce the
 * renderer-owned attributes (engine 47f) so composer.css is checked against
 * what hosts actually render, not a paraphrase of it.
 */
function ComposerStates(): ReactNode {
  const chips = ["Active sessions", "This week", "Heavy", "Deload", "Missed", "Competition block", "Unlogged only"];
  const batchField = (rowId: string, label: string) => (
    <FieldFrame inputId={rowId} errorId={`${rowId}-errors`} label={label} required={false} errors={[]}>
      <input id={rowId} data-yadad="text" data-part="input" type="text" defaultValue="" />
    </FieldFrame>
  );
  const checklistColumns = [
    { id: "done", headerId: "g-checklist-col-done", label: "Done", sortable: false },
    { id: "title", headerId: "g-checklist-col-title", label: "Set", sortable: false },
  ];
  const checklistRow = (n: number, done: boolean) => ({
    id: `set-${n}`,
    cells: [
      <BooleanInput key="done" inputId={`g-checklist-done-${n}`} field={{ id: "done", type: "boolean", label: "Done" } as never} value={done} onChange={() => {}} invalid={false} labelledBy="g-checklist-col-done" />,
      <span key="title">{`Set ${n} — 5 × 5 @ 80 kg`}</span>,
    ] as [ReactNode, ReactNode],
  });
  return (
    <>
      {state("chips-row", "saved-filter chips: one lit (aria-pressed), the rest open", <ChipRow label="Saved filters">{chips.slice(0, 4).map((c, i) => <Chip key={c} label={c} pressed={i === 1} onPress={() => {}} />)}</ChipRow>)}
      {state("chips-row-all-lit", "every chip lit — the selected look must hold side by side", <ChipRow label="Saved filters (all lit)">{chips.slice(0, 3).map((c) => <Chip key={c} label={c} pressed onPress={() => {}} />)}</ChipRow>)}
      {state("chips-row-phone", "phone frame (320px content): the chip row wraps, it never side-scrolls", <div className="phone-frame" style={{ inlineSize: "320px" }}><ChipRow label="Saved filters (phone)">{chips.map((c, i) => <Chip key={c} label={c} pressed={i === 0} onPress={() => {}} />)}</ChipRow></div>)}
      {state("batch-composer", "repeat: batch — two rows on a token hairline, each with its Remove, then “+ another” and the row count", <div><div data-yadad-batch-row="">{batchField("g-batch-0", "Exercise")}<Button label="Remove row" type="button" variant="secondary" disabled={false} onPress={() => {}} /></div><div data-yadad-batch-row="">{batchField("g-batch-1", "Exercise")}<Button label="Remove row" type="button" variant="secondary" disabled={false} onPress={() => {}} /></div><div data-yadad-batch-controls=""><Button label="+ another" type="button" variant="secondary" disabled={false} onPress={() => {}} /><span data-yadad-batch-count="" role="status">2 rows</span></div></div>)}
      {state("checklist-rows", "sub-record checklist: a ticked row strikes through (never the tick alone), a pending row does not; the add-step sits under the table", <div data-yadad-sub-records="session_set"><p role="status" data-yadad-sub-records-status="">Set 2: done.</p><TableComponent caption="session_set rows" columns={checklistColumns} rows={[checklistRow(1, true), checklistRow(2, false)]} onSort={() => {}} empty={<span>No rows yet.</span>} actionsLabel="Actions" /><div data-yadad-sub-record-add=""><input data-testid="sub-record-input-session_set" type="text" placeholder="Next set" aria-label="Next set" /><Button label="Add" type="submit" variant="primary" disabled={false} onPress={() => {}} /></div></div>)}
    </>
  );
}

function TableState({ caption, many, idPrefix, loading = false }: { caption: string; many?: boolean; idPrefix: string; loading?: boolean }): ReactNode {
  const columns = [
    { id: "day", headerId: `${idPrefix}-col-day`, label: "Day", sortable: true },
    { id: "weight", headerId: `${idPrefix}-col-weight`, label: "Weight", sortable: true },
    { id: "actions", headerId: `${idPrefix}-col-actions`, label: "Actions", sortable: false },
  ] as const;
  const long = "The longest cell text in the gallery, long enough to wrap in a narrow column without pushing the page sideways.";
  const rows = many
    ? Array.from({ length: 40 }, (_, i) => ({
        id: `r${i}`,
        cells: [`2026-10-${String(40 - i).padStart(2, "0")}`, i % 2 === 0 ? long : "100 kg", i % 3 === 0 ? long : "—"],
      }))
    : [
        { id: "r1", cells: ["2026-10-04", "100 kg", "—"] },
        { id: "r2", cells: ["2026-10-03", "95 kg", "—"] },
      ];
  return <TableComponent caption={caption} columns={[...columns]} rows={rows} onSort={() => {}} empty="No sets yet" loading={loading} />;
}

function TableSortStates(): ReactNode {
  const rows = [
    { id: "r1", cells: ["2026-10-04", "100 kg", "—"] },
    { id: "r2", cells: ["2026-10-03", "95 kg", "—"] },
  ];
  const columns = (idPrefix: string, sort?: "asc" | "desc") =>
    [
      { id: "day", headerId: `${idPrefix}-col-day`, label: "Day", sortable: true, ...(sort ? { sort } : {}) },
      { id: "weight", headerId: `${idPrefix}-col-weight`, label: "Weight", sortable: true },
      { id: "actions", headerId: `${idPrefix}-col-actions`, label: "Actions", sortable: false },
    ] as const;
  return (
    <>
      {state("table-sort-none", "sortable headers: no sort", <Table caption="Sets (unsorted)" columns={[...columns("g-sort-none")]} rows={rows} onSort={() => {}} empty="No sets" />)}
      {state("table-sort-asc", "sortable headers: ascending", <Table caption="Sets (ascending)" columns={[...columns("g-sort-asc", "asc")]} rows={rows} onSort={() => {}} empty="No sets" />)}
      {state("table-sort-desc", "sortable headers: descending", <Table caption="Sets (descending)" columns={[...columns("g-sort-desc", "desc")]} rows={rows} onSort={() => {}} empty="No sets" />)}
      {state("table-unsortable", "unsortable headers (sortable: false) are plain text: no button, no arrow, no pointer", <Table caption="Sets (always newest first)" columns={[{ id: "day", headerId: "g-unsort-col-day", label: "Day", sortable: false }, { id: "weight", headerId: "g-unsort-col-weight", label: "Weight", sortable: false }, { id: "actions", headerId: "g-unsort-col-actions", label: "Actions", sortable: false }]} rows={rows} onSort={() => {}} empty="No sets" />)}
      {state("page-notice-info", "page notice, info: a polite status region above the table", <div><p role="status" data-yadad-page-notice="" data-tone="info">Showing results from the last 90 days.</p><Table caption="Sets (info notice)" columns={[...columns("g-notice-info")]} rows={rows} onSort={() => {}} empty="No sets" /></div>)}
      {state("page-notice-warning", "page notice, warning: thicker bar and outline, not colour alone", <div><p role="status" data-yadad-page-notice="" data-tone="warning">Served without vector search; results are ordered by date and may be incomplete.</p><Table caption="Sets (warning notice)" columns={[...columns("g-notice-warn")]} rows={rows} onSort={() => {}} empty="No sets" /></div>)}
    </>
  );
}

/**
 * Card 52 (RFC 0013 item 5): a grouped table. The engine sends `groups` —
 * one entry per group, in order, covering every row — and the table draws
 * one `tbody` per group headed by a `th scope="rowgroup"`. The first group
 * continued from the page before, so its heading carries "(continued)".
 * The phone frame shows the same table stacked: the heading stays a band
 * above the group's cards.
 */
function TableGroupStates(): ReactNode {
  const rows = [
    { id: "gr1", cells: ["2026-10-05", "100 kg"] },
    { id: "gr2", cells: ["2026-10-05", "95 kg"] },
    { id: "gr3", cells: ["2026-10-04", "90 kg"] },
    { id: "gr4", cells: ["2026-10-04", "85 kg"] },
    { id: "gr5", cells: ["2026-10-03", "80 kg"] },
  ];
  const groups = [
    { id: "day-10-05", heading: "Sunday 2026-10-05", firstRow: 0, continued: true },
    { id: "day-10-04", heading: "Saturday 2026-10-04", firstRow: 2, continued: false },
    { id: "day-10-03", heading: "Friday 2026-10-03", firstRow: 4, continued: false },
  ];
  // headerIds carry the state prefix: the phone frame draws the same table a
  // second time on one page, and two tables must not share header ids.
  const table = (idPrefix: string): ReactNode => (
    <Table
      caption="Sets (grouped by day)"
      columns={[
        { id: "day", headerId: `${idPrefix}-col-day`, label: "Day", sortable: true },
        { id: "weight", headerId: `${idPrefix}-col-weight`, label: "Weight", sortable: true },
      ]}
      rows={rows}
      onSort={() => {}}
      empty="No sets"
      groups={groups}
    />
  );
  return (
    <>
      {state("table-groups", "grouped table (RFC 0013 item 5): one tbody per group headed by a row-group header; the first group continued from the page before carries “(continued)”", table("g-groups"))}
      {state("table-groups-phone", "the same grouped table in a 320px frame: headings stay, rows stack as cards", <div className="phone-frame" style={{ inlineSize: "320px" }}>{table("g-groups-phone")}</div>)}
    </>
  );
}

/**
 * Card 41: a table whose columns compete for width, with a Button in the last
 * cell and tag chips in another. `overflow-wrap: anywhere` once lowered their
 * minimum width to one character, so the browser squeezed "Edit" and the chips
 * letter by letter. The wide state is a real table at desktop width; the
 * narrow one caps the container just above the stacked-layout breakpoint.
 */
function TableSqueezeStates(): ReactNode {
  const tags = baseRegistry.fields.tags;
  const TagsDisplayCell = tags?.Display;
  const field = samples.tags.field;
  const columns = (idPrefix: string) => [
    { id: "note", headerId: `${idPrefix}-col-note`, label: "Note", sortable: false },
    { id: "tags", headerId: `${idPrefix}-col-tags`, label: "Tags", sortable: false },
    { id: "edit", headerId: `${idPrefix}-col-edit`, label: "Edit", sortable: false },
  ];
  const long = "Felt strong today, moved the warm-up sets up a notch and kept the rest between sets short because the room was empty and nobody was waiting for the rack";
  const rows = [
    { id: "r1", cells: [long, TagsDisplayCell ? <TagsDisplayCell field={field} value={["squat", "heavy"]} /> : "", <Button label="Edit" type="button" variant="secondary" disabled={false} onPress={() => {}} />] },
    { id: "r2", cells: [long, TagsDisplayCell ? <TagsDisplayCell field={field} value={["bench press", "light", "tempo", "accessory work"]} /> : "", <Button label="Edit" type="button" variant="secondary" disabled={false} onPress={() => {}} />] },
  ];
  return (
    <>
      {state("table-squeeze", "buttons and chips beside a long-text column keep their words whole (card 41)", <Table caption="Notes" columns={columns("g-sq")} rows={rows} onSort={() => {}} empty="No notes" />)}
      {state("table-squeeze-narrow", "the same table in a 56ch container, just above the stacked layout (card 41)", <div style={{ maxInlineSize: "56ch" }}><Table caption="Notes (narrow)" columns={columns("g-sqn")} rows={rows} onSort={() => {}} empty="No notes" /></div>)}
    </>
  );
}

/** Record actions in table rows (RFC 0007): one action, several, pending, danger. */
function TableActionsStates(): ReactNode {
  const columns = (idPrefix: string) => [
    { id: "day", headerId: `${idPrefix}-col-day`, label: "Day", sortable: false },
    { id: "weight", headerId: `${idPrefix}-col-weight`, label: "Weight", sortable: false },
  ];
  const rows = [
    { id: "r1", cells: ["2026-10-04", "100 kg"], actions: [{ id: "a1", label: "Open", tone: "neutral", pending: false, onPress: () => {} }] },
    {
      id: "r2",
      cells: ["2026-10-03", "95 kg"],
      actions: [
        { id: "a1", label: "Open", tone: "neutral", pending: false, onPress: () => {} },
        { id: "a2", label: "Duplicate", tone: "neutral", pending: false, onPress: () => {} },
        { id: "a3", label: "Delete", tone: "danger", pending: false, onPress: () => {} },
      ],
    },
    {
      id: "r3",
      cells: ["2026-10-02", "90 kg"],
      actions: [
        { id: "a1", label: "Open", tone: "neutral", pending: true, onPress: () => {} },
        { id: "a3", label: "Delete", tone: "danger", pending: true, onPress: () => {} },
      ],
    },
  ] as const;
  return (
    <>
      {state("table-actions-one", "actions: one per row", <Table caption="Sets (one action)" columns={columns("g-actions-one")} rows={[...rows.slice(0, 1)]} onSort={() => {}} empty="No sets" />)}
      {state("table-actions-several", "actions: several and a danger tone", <Table caption="Sets (several actions)" columns={columns("g-actions-several")} rows={[...rows.slice(0, 2)]} onSort={() => {}} empty="No sets" />)}
      {state("table-actions-pending", "actions: pending (buttons disabled, Working...)", <Table caption="Sets (pending)" columns={columns("g-actions-pending")} rows={[...rows]} onSort={() => {}} empty="No sets" actionsLabel="Do" />)}
      {state("actions-dialog-confirm", "action asks for confirmation (dialog: Cancel + Confirm; the row goes pending after)", <ActionsDialogState scenario="confirm" />)}
      {state("actions-dialog-reason", "action asks for a reason (empty Reason keeps the dialog open with its validation error)", <ActionsDialogState scenario="reason" />)}
      {state("actions-dialog-refused", "a refused action (after the dialog closes, the view shows the refusal in an ErrorSummary)", <ActionsDialogState scenario="refused" />)}
      {state("actions-dialog-stale", "a stale action (the record changed; the ErrorSummary says reload after the dialog closes)", <ActionsDialogState scenario="stale" />)}
    </>
  );
}

/**
 * Card 14d: actions and dialogs together, as the RFC 0007 review screens
 * compose them. One row carries the action; pressing it opens the dialog the
 * action needs; after the dialog closes the view shows what the renderer
 * decided (a refusal or a stale-record message in the view's ErrorSummary).
 * `scenario` picks which; the phone-frame keeps the non-modal chrome at
 * phone width while the check viewport does the modal.
 */
type ActionsDialogScenario = "confirm" | "reason" | "refused" | "stale";

function ActionsDialogState({ scenario }: { scenario: ActionsDialogScenario }): ReactNode {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [note, setNote] = useState("");
  const invalidNote = note === "";
  const [viewErrors, setViewErrors] = useState<readonly DocumentError[]>([]);
  const [done, setDone] = useState<string | null>(null);
  const columns = [
    { id: "day", headerId: `g-ad-${scenario}-day`, label: "Day", sortable: false },
    { id: "weight", headerId: `g-ad-${scenario}-weight`, label: "Weight", sortable: false },
  ];
  const actionLabel = scenario === "confirm" ? "Archive" : scenario === "reason" ? "Add note" : scenario === "refused" ? "Export" : "Delete";
  const rows = [
    {
      id: "r1",
      cells: ["2026-10-04", "100 kg"] as const,
      actions: [{ id: "a1", label: actionLabel, tone: scenario === "stale" ? ("danger" as const) : ("neutral" as const), pending, onPress: () => { setViewErrors([]); setDone(null); setNote(""); setOpen(true); } }],
    },
  ];
  const closeDialog = (): void => setOpen(false);
  const finish = (outcome: "done" | "refused" | "stale"): void => {
    setOpen(false);
    setPending(true);
    setTimeout(() => {
      setPending(false);
      if (outcome === "done") setDone(scenario === "reason" ? `Note saved: "${note}".` : `${actionLabel} completed.`);
      if (outcome === "refused") setViewErrors([invalidError("/export", "Export refused: you do not own this record.")]);
      if (outcome === "stale") setViewErrors([invalidError("/record", "The record changed since the dialog opened. Reload and try again.")]);
    }, 1200);
  };
  const titleId = `g-ad-${scenario}-name`;
  const titleErrorId = `g-ad-${scenario}-name-errors`;
  return (
    <div className="phone-frame">
      <Table caption={`Sets (${scenario})`} columns={columns} rows={[...rows]} onSort={() => {}} empty="No sets" />
      {viewErrors.length > 0 ? <ErrorSummary id={`g-ad-${scenario}-view-errors`} errors={viewErrors} /> : null}
      {done !== null ? <p className="note">{done}</p> : null}
      {open ? (
        <Dialog label={scenario === "confirm" ? "Archive this set?" : scenario === "reason" ? "Add a note" : scenario === "refused" ? "Export the log?" : "Delete this set?"} onClose={closeDialog}>
          {scenario === "confirm" ? <p>Archived sets stay out of the table. You can undo it from History.</p> : null}
          {scenario === "refused" ? <p>The renderer asks the server; a refusal lands in the view's ErrorSummary when this closes.</p> : null}
          {scenario === "stale" ? <p>Deleting is permanent. The server rejects it if the record changed since this opened.</p> : null}
          {scenario === "reason" ? (
            <>
              <FieldFrame inputId={titleId} errorId={titleErrorId} label="Reason" required errors={invalidNote ? [requiredError("/note")] : []}>
                <Host
                  component={TextEntry?.Input as unknown as (props: FieldInputProps<"text">) => ReactNode}
                  props={{
                    inputId: titleId,
                    field: { ...samples.text.field, required: true },
                    value: note || undefined,
                    onChange: (v: string | undefined) => setNote(v ?? ""),
                    invalid: invalidNote,
                    ...(invalidNote ? { describedBy: titleErrorId } : {}),
                  }}
                />
              </FieldFrame>
              {/* FieldFrame renders the field's own role="alert" errors (its
                  errorId) — a second ErrorSummary here would only repeat it.
                  ErrorSummary stays reserved for view-level refusals. */}
            </>
          ) : null}
          <Button label="Cancel" type="button" variant="secondary" disabled={false} onPress={closeDialog} />
          <Button
            label={scenario === "reason" ? "Save" : "Confirm"}
            type="button"
            variant="primary"
            disabled={false}
            onPress={() => {
              if (scenario === "reason" && invalidNote) return; // keep the dialog open; its ErrorSummary explains
              finish(scenario === "refused" ? "refused" : scenario === "stale" ? "stale" : "done");
            }}
          />
        </Dialog>
      ) : null}
    </div>
  );
}

function TabsState({ many }: { many?: boolean }): ReactNode {
  const tabs = many
    ? ["Log", "History", "Stats", "Goals", "Equipment", "Diet", "Recovery", "Calendar", "Export", "Settings"].map((title, i) => ({ id: `t${i}`, title }))
    : [
        { id: "log", title: "Log" },
        { id: "history", title: "History" },
      ];
  const [selected, setSelected] = useState(tabs[0]?.id ?? "");
  const title = tabs.find((t) => t.id === selected)?.title ?? selected;
  return (
    <Tabs label={many ? "Dashboard (many tabs)" : "Training"} tabs={tabs} selected={selected} onSelect={setSelected} panel={<p>Panel for {title}</p>} />
  );
}

/** Builds the CalendarProps<ReactNode> content: title + small detail fields, with a real gap between them (card 11 issue 1). */
function entryContent(title: string, detail?: string): ReactNode {
  return (
    <>
      <span>{title}</span>
      {detail ? <span className="calendar-entry-detail">{detail}</span> : null}
    </>
  );
}

/**
 * A stateful month/week calendar harness: owns the visible range like a real
 * renderer would. `movable`/`openable` wire onMove/onOpenEntry with a tiny
 * local "renderer": it owns entry state, optimistic move, and an
 * announcement — moves onto a weekend are refused, to demo that path
 * (cards 8/9; card 7 passed neither).
 */
function CalendarHarness({
  id,
  initialMode,
  oneModeOnly,
  initialAnchor,
  entries,
  legend,
  legendItems,
  notice,
  movable,
  openable,
  doneable,
  maxEntriesPerDay = 3,
  listStart,
  chosenDay,
  phoneLayout,
}: {
  id: string;
  initialMode: "month" | "week" | "3day" | "5day";
  /** The view's busy-day cutoff the renderer resolves into each day's `overflow` (RFC 0008 item 7; default 3). */
  maxEntriesPerDay?: number;
  oneModeOnly?: boolean;
  initialAnchor: string;
  entries: typeof calendarFixtureEntries;
  legend?: boolean;
  /** Card 58 point 2: the legend the entries' colours come from; defaults to calendarLegend. */
  legendItems?: readonly { slot: number; label: string; color?: string }[];
  notice?: ReactNode;
  movable?: boolean;
  openable?: boolean;
  /** Every entry gets the completion checkbox (RFC 0008 item 3); the third one is locked (disabled). */
  doneable?: boolean;
  /** Card 33b: "today" starts the list at today with the Earlier fold. */
  listStart?: "period" | "today";
  /** Card 58 (RFC 0013 item 19): the view declares a chosen day. The harness is the host: a press on any day moves the mark. */
  chosenDay?: string;
  /** Card 58: what a phone shows in place of the day list ("grid" shows the phone month grid). */
  phoneLayout?: "list" | "grid";
}): ReactNode {
  const [doneIds, setDoneIds] = useState<ReadonlySet<string>>(new Set());
  const [mode, setMode] = useState<"month" | "week" | "3day" | "5day">(initialMode);
  const [anchor, setAnchor] = useState(initialAnchor);
  const [localEntries, setLocalEntries] = useState(entries);
  const [announcement, setAnnouncement] = useState<{ seq: number; text: string } | undefined>(undefined);
  const [openedId, setOpenedId] = useState<string | null>(null);
  // Card 58: the chosen day the harness holds, like a renderer would. Starts
  // on the prop; a press on any day moves it (onDayChosen is set only when the
  // view declares chosen, i.e. when the prop is given).
  const [chosen, setChosen] = useState<string | undefined>(chosenDay);
  const seqRef = useRef(0);

  const addDaysISO = (iso: string, n: number): string => {
    const d = new Date(`${iso}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
  };
  const fromISO = (iso: string): Date => new Date(`${iso}T00:00:00Z`);

  // Card 33a: a rolling "<n>day" period is n consecutive days from the
  // anchor (the renderer's periodFirst for weekStartsOn=0 is the anchor
  // itself when the anchor starts the period), titled with the same range
  // label as a week, one weekday header per column starting at the anchor's
  // weekday — the same math @yadad/runtime's periodGridDates/weekdayLabels
  // do; the gallery reimplements fixtures rather than importing the runtime.
  const period = mode === "3day" || mode === "5day" ? Number(mode[0]) : null;
  const dates = period !== null ? Array.from({ length: period }, (_, i) => addDaysISO(anchor, i)) : mode === "month" ? monthGridDates(anchor) : weekGridDates(anchor);
  const title = period !== null ? weekTitle(dates) : mode === "month" ? monthTitle(anchor) : weekTitle(dates);
  const weekdays =
    period !== null
      ? Array.from({ length: period }, (_, i) => {
          const name = fromISO(addDaysISO(anchor, i)).toLocaleDateString("en-US", { weekday: "long", timeZone: "UTC" });
          return { short: name.slice(0, 3), long: name };
        })
      : calendarWeekdays;
  const days = calendarDays(dates, mode === "month" ? anchor : dates[0] ?? anchor, localEntries, undefined, legendItems).map((d) => ({
    ...d,
    ...(d.entries.length > maxEntriesPerDay ? { overflow: { shown: maxEntriesPerDay, hidden: d.entries.length - maxEntriesPerDay } } : {}),
    entries: d.entries.map((e, i) => ({
      ...e,
      content: entryContent(e.title, e.detail),
      ...(doneable
        ? {
            done: {
              checked: doneIds.has(e.id),
              disabled: i % 3 === 2,
              toggle: () => setDoneIds((prev) => (prev.has(e.id) ? new Set([...prev].filter((x) => x !== e.id)) : new Set([...prev, e.id]))),
            },
          }
        : {}),
    })),
  }));

  const step = (n: number): void => {
    setAnchor((a) => {
      const d = new Date(`${a}T00:00:00Z`);
      if (mode === "month") d.setUTCMonth(d.getUTCMonth() + n);
      // Card 33a: a rolling period pages by its own length (runtime's
      // shiftAnchor), week by 7.
      else d.setUTCDate(d.getUTCDate() + n * (period ?? 7));
      return d.toISOString().slice(0, 10);
    });
  };

  const onMove = movable
    ? (id: string, date: string): void => {
        const entry = localEntries.find((e) => e.id === id);
        if (!entry) return;
        const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
        seqRef.current += 1;
        if (weekday === 0 || weekday === 6) {
          setAnnouncement({ seq: seqRef.current, text: `Move refused: "${entry.title}" can't be scheduled on a weekend.` });
          return;
        }
        setLocalEntries((prev) => prev.map((e) => (e.id === id ? { ...e, date } : e)));
        setAnnouncement({ seq: seqRef.current, text: `Moved "${entry.title}" to ${date}.` });
      }
    : undefined;

  const onOpenEntry = openable ? (id: string): void => setOpenedId(id) : undefined;

  // CalendarMode covers 1day..6day; this harness only wires month/week/3day/
  // 5day, so any other mode is ignored rather than corrupting the state.
  const onModeChange = (next: CalendarMode): void => {
    if (next === "month" || next === "week" || next === "3day" || next === "5day") setMode(next);
  };

  const harnessModes: { mode: "month" | "week" | "3day" | "5day"; label: string }[] =
    oneModeOnly
      ? [{ mode, label: mode === "month" ? "Month" : mode === "week" ? "Week" : `${period} days` }]
      : [
          { mode: "month", label: "Month" },
          { mode: "week", label: "Week" },
          { mode: "3day", label: "3 days" },
          { mode: "5day", label: "5 days" },
        ];

  return (
    <>
      <Calendar
        label={id}
        title={title}
        mode={mode}
        modes={harnessModes}
        weekdays={weekdays}
        days={days}
        legend={legend === false ? [] : [...(legendItems ?? calendarLegend)]}
        loading={false}
        {...(notice !== undefined ? { notice } : {})}
        {...(announcement ? { announcement } : {})}
        onModeChange={onModeChange}
        onPrevious={() => step(-1)}
        onNext={() => step(1)}
        onToday={() => setAnchor(CALENDAR_TODAY)}
        {...(listStart ? { listStart } : {})}
        {...(onMove ? { onMove } : {})}
        {...(onOpenEntry ? { onOpenEntry } : {})}
        {...(phoneLayout !== undefined ? { phoneLayout } : {})}
        {...(chosen !== undefined ? { chosenDay: chosen } : {})}
        {...(chosenDay !== undefined ? { onDayChosen: (d: string) => setChosen(d) } : {})}
      />
      {openedId ? <p className="note">Opened entry: {openedId}</p> : null}
      {chosen !== undefined ? <p className="note" data-part="chosen-note">Chosen day: {chosen}</p> : null}
    </>
  );
}

/** Builds BoardProps<ReactNode> columns: title plus small card fields, as the renderer would. */
function boardCard(n: number, title: string, detail?: string, detail2?: string): BoardCard<ReactNode> {
  return {
    id: `r${n}`,
    label: [title, detail, detail2].filter(Boolean).join(", "),
    movable: false,
    pending: false,
    content: (
      <>
        <span>{title}</span>
        {detail ? <span className="calendar-entry-detail">{detail}</span> : null}
        {detail2 ? <span className="calendar-entry-detail">{detail2}</span> : null}
      </>
    ),
  };
}

function boardColumn(id: string, label: string, cards: BoardCard<ReactNode>[], droppable = true): BoardColumn<ReactNode> {
  return { id, label, count: cards.length, droppable, cards };
}

const STATUS_NAMES = ["To do", "In progress", "Review", "Done"] as const;
const OWNER_NAMES = ["Ada", "Grace", "Linus"] as const;

/** A stateful board harness: owns the group-by choice like a real renderer would. */
function BoardHarness({
  id,
  columnsBy,
  many,
  emptyColumn,
  openable,
  notice,
  coloured,
}: {
  id: string;
  columnsBy?: "status" | "owner";
  many?: boolean;
  emptyColumn?: boolean;
  /** Columns carry the RFC 0008 item 5 colour hint: three vocabulary hexes, the rest none; the last in-use one is outside the vocabulary. */
  coloured?: boolean;
  openable?: boolean;
  notice?: ReactNode;
}): ReactNode {
  const [field, setField] = useState<string>(columnsBy ?? "status");
  const [opened, setOpened] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState<{ seq: number; text: string } | undefined>(undefined);
  const seq = useRef(0);
  const total = many ? 40 : 7;
  const rows = Array.from({ length: total }, (_, i) => ({
    n: i + 1,
    title: i % 5 === 0 ? `Task ${i + 1}: a long title that wraps over several lines to check the card` : `Task ${i + 1}`,
    status: STATUS_NAMES[i % (emptyColumn ? 3 : 4)] as string,
    owner: OWNER_NAMES[i % 3] as string,
    due: `2026-11-${String((i % 28) + 1).padStart(2, "0")}`,
  }));
  const byField = (names: readonly string[], key: "status" | "owner"): BoardColumn<ReactNode>[] =>
    names.map((name) => boardColumn(`v:${name}`, name, rows.filter((r) => r[key] === name).map((r) => boardCard(r.n, r.title, `Owner: ${r.owner}`, `Due: ${r.due}`))));
  const columns: BoardColumn<ReactNode>[] = many
    ? [...byField(field === "owner" ? OWNER_NAMES : STATUS_NAMES, field === "owner" ? "owner" : "status"),
       ...Array.from({ length: 8 }, (_, i) => boardColumn(`v:extra${i}`, `Extra column ${i + 1}`, []))]
    : byField(field === "owner" ? OWNER_NAMES : STATUS_NAMES, field === "owner" ? "owner" : "status");
  const hexes = ["#464ea9", "#d13438", "#107c10", "#123456"];
  const shown = coloured ? columns.map((c, i) => (hexes[i] === undefined ? c : { ...c, color: hexes[i] as string })) : columns;
  return (
    <>
      <Board
        label={id}
        groupChoices={[
          { field: "status", label: "Status" },
          { field: "owner", label: "Owner" },
        ]}
        groupField={field}
        columns={shown}
        loading={false}
        {...(notice !== undefined ? { notice } : {})}
        {...(announcement ? { announcement } : {})}
        onGroupBy={(f) => {
          setField(f);
          seq.current += 1;
          setAnnouncement({ seq: seq.current, text: `Grouped by ${f === "owner" ? "Owner" : "Status"}, ${f === "owner" ? 3 : 4} columns` });
        }}
        {...(openable ? { onOpenCard: setOpened } : {})}
      />
      {opened ? <p className="note">Opened card: {opened}</p> : null}
    </>
  );
}

/**
 * A board whose cards can move, like a renderer would drive it: the harness
 * (not the component) changes a card's column. Every third card is not
 * movable, and a move into "Done" is refused with a live-announced message.
 * `readOnly` withholds `onMove`, as the renderer does for a viewer who may not edit.
 */
function MovableBoardHarness({ id, readOnly, doneable, longTitle, noValue }: { id: string; readOnly?: boolean; doneable?: boolean; longTitle?: boolean; noValue?: boolean }): ReactNode {
  const [doneIds, setDoneIds] = useState<ReadonlySet<number>>(new Set());
  const [rows, setRows] = useState(() =>
    Array.from({ length: 9 }, (_, i) => ({ n: i + 1, status: STATUS_NAMES[i % 3] as string })),
  );
  const [announcement, setAnnouncement] = useState<{ seq: number; text: string } | undefined>(undefined);
  const seq = useRef(0);
  const say = (text: string): void => {
    seq.current += 1;
    setAnnouncement({ seq: seq.current, text });
  };
  const makeColumn = (value: string, name: string): BoardColumn<ReactNode> =>
    boardColumn(
      `v:${value}`,
      name,
      rows
        .filter((r) => r.status === value)
        .map((r) => ({
          ...boardCard(r.n, longTitle ? `Task_${r.n}_with_a_very_long_title_that_has_no_spaces_to_wrap_on_at_all_not_even_one` : `Task ${r.n}`, r.n % 3 === 0 ? "Locked" : undefined),
          movable: r.n % 3 !== 0,
          ...(doneable
            ? {
                done: {
                  checked: doneIds.has(r.n),
                  disabled: r.n % 3 === 0,
                  toggle: () => setDoneIds((prev) => (prev.has(r.n) ? new Set([...prev].filter((x) => x !== r.n)) : new Set([...prev, r.n]))),
                },
              }
            : {}),
        })),
    );
  const columns = STATUS_NAMES.map((name) => makeColumn(name, name));
  // With `noValue`, the empty "No status" column is hidden like the renderer hides it (engine 56a), and handed over as
  // `hiddenColumns` while empty (56b). Once a card is in it, it is an ordinary column.
  const noValueColumn = noValue ? makeColumn("", "No status") : undefined;
  const noValueHidden = noValueColumn !== undefined && noValueColumn.cards.length === 0;
  if (noValueColumn && !noValueHidden) columns.push(noValueColumn);
  return (
    <Board
      label={id}
      groupChoices={[{ field: "status", label: "Status" }]}
      groupField="status"
      columns={columns}
      {...(noValueColumn && noValueHidden ? { hiddenColumns: [noValueColumn] } : {})}
      loading={false}
      {...(announcement ? { announcement } : {})}
      onGroupBy={() => undefined}
      onOpenCard={() => undefined}
      {...(readOnly
        ? {}
        : {
            onMove: (recordId: string, columnId: string) => {
              const name = columnId.replace(/^v:/, "");
              const n = Number(recordId.slice(1));
              if (name === "Done") {
                say(`Move refused: Task ${n} can't be moved to Done.`);
                return;
              }
              setRows((rs) => rs.map((r) => (r.n === n ? { ...r, status: name } : r)));
              say(`Moved Task ${n} to ${name === "" ? "No status" : name}.`);
            },
          })}
    />
  );
}

/**
 * A board whose cards carry record actions (RFC 0007): the first card has one
 * action, the next has several (last one danger), and pressing "Archive"
 * puts that card's actions in flight for a moment — buttons disabled and the
 * "Working..." live region speaking — then drops the card, like a renderer
 * would. Actions exist whether or not the board is movable.
 */
function ActionsBoardHarness({ id }: { id: string }): ReactNode {
  const [archived, setArchived] = useState<string[]>([]);
  const [pendingId, setPendingId] = useState<string | undefined>(undefined);
  const archive = (cardId: string): void => {
    setPendingId(cardId);
    setTimeout(() => {
      setPendingId(undefined);
      setArchived((a) => [...a, cardId]);
    }, 1500);
  };
  const press = (): void => undefined;
  const mk = (n: number, title: string): BoardCard<ReactNode> => {
    const base = boardCard(n, title, `Owner: ${OWNER_NAMES[n % 3]}`);
    if (archived.includes(base.id)) return { ...base, content: <span>{title} (archived)</span> };
    const pending = pendingId === base.id;
    // The first two cards are movable too: the actions cluster sits next to
    // the "Move to…" path, which is where the RFC puts it.
    if (n === 1) return { ...base, movable: true, pending, actions: [{ id: "open", label: "Open", tone: "neutral", pending, onPress: press }] };
    if (n === 2)
      return {
        ...base,
        movable: true,
        pending,
        actions: [
          { id: "open", label: "Open", tone: "neutral", pending, onPress: press },
          { id: "dup", label: "Duplicate", tone: "neutral", pending, onPress: press },
          { id: "arch", label: "Archive", tone: "danger", pending, onPress: () => archive(base.id) },
        ],
      };
    return base;
  };
  const columns = [boardColumn("v:todo", "To do", [1, 2, 3].map((n) => mk(n, `Task ${n}`))), boardColumn("v:done", "Done", [])];
  return (
    <Board
      label={id}
      groupChoices={[{ field: "status", label: "Status" }]}
      groupField="status"
      columns={columns}
      loading={false}
      onGroupBy={() => undefined}
      onOpenCard={() => undefined}
      onMove={() => undefined}
    />
  );
}

/**
 * The same board in German (card 15a): every word the Board speaks — the
 * pending live region, the menu trigger and its names, Cancel, Move to…,
 * Group by, the empty column, the card/card count — arrives through the
 * `strings` prop, so the gallery proves the set is not English-locked.
 */
function GermanBoardHarness({ id }: { id: string }): ReactNode {
  const [pendingId, setPendingId] = useState<string | undefined>(undefined);
  const archive = (cardId: string): void => {
    setPendingId(cardId);
    setTimeout(() => setPendingId(undefined), 1500);
  };
  const press = (): void => undefined;
  const mk = (n: number, title: string): BoardCard<ReactNode> => {
    const base = boardCard(n, title, `Bearbeiter: ${OWNER_NAMES[n % 3]}`);
    const pending = pendingId === base.id;
    if (n === 2)
      return {
        ...base,
        movable: true,
        pending,
        actions: [
          { id: "open", label: "Öffnen", tone: "neutral", pending, onPress: press },
          { id: "arch", label: "Archivieren", tone: "danger", pending, onPress: () => archive(base.id) },
        ],
      };
    return { ...base, movable: n !== 3, pending };
  };
  const columns = [boardColumn("v:todo", "Zu erledigen", [1, 2, 3].map((n) => mk(n, `Aufgabe ${n}`))), boardColumn("v:done", "Fertig", [])];
  return (
    <BoardComponent
      label={id}
      groupChoices={[{ field: "status", label: "Status" }, { field: "owner", label: "Bearbeiter" }]}
      groupField="status"
      columns={columns}
      loading={false}
      onGroupBy={() => undefined}
      onOpenCard={() => undefined}
      onMove={() => undefined}
      strings={{
        workingLabel: "Wird geladen...",
        menuLabel: "Aktionen…",
        menuAriaLabel: (card) => `Aktionen ${card}`,
        menuPanelAriaLabel: (card) => `Aktionen ${card}`,
        cancelLabel: "Abbrechen",
        moveLabel: "Verschieben nach…",
        moveAriaLabel: (card) => `Verschieben nach… ${card}`,
        movePanelAriaLabel: (card) => `Verschiebe ${card}`,
        moveToLabel: (card) => `Verschiebe ${card} nach`,
        chooseColumnLabel: "Spalte wählen",
        moveConfirmLabel: "Verschieben",
        groupByLabel: "Gruppieren nach",
        loadingLabel: "Karten werden geladen…",
        emptyLabel: "Keine Karten",
        columnCountLabel: (count) => `${count} ${count === 1 ? "Karte" : "Karten"}`,
      }}
    />
  );
}

/**
 * A calendar whose entries carry record actions (RFC 0007): the entry on the
 * 20th with one action shows a plain button, the one with several shows the
 * "Actions…" menu; Cancel closes it, Escape returns to the trigger. "Delete"
 * is danger and really removes the entry after a 1500ms pending beat, and the
 * entries stay movable so the actions cluster sits next to "Move to day…".
 */
function ActionsCalendarHarness({ id }: { id: string }): ReactNode {
  const [removed, setRemoved] = useState<string[]>([]);
  const [pendingId, setPendingId] = useState<string | undefined>(undefined);
  const [moves, setMoves] = useState<Record<string, string>>({});
  const remove = (entryId: string): void => {
    setPendingId(entryId);
    setTimeout(() => {
      setPendingId(undefined);
      setRemoved((r) => [...r, entryId]);
    }, 1500);
  };
  const press = (): void => undefined;
  const base = calendarFixtureEntries.filter((e) => !removed.includes(e.id) && e.date === "2026-10-20");
  const withActions = base.map((e) => {
    const date = moves[e.id] ?? e.date;
    const pending = pendingId === e.id;
    if (e.id === "e3") return { ...e, date, pending, actions: [{ id: "open", label: "Open", tone: "neutral" as const, pending, onPress: press }] };
    if (e.id === "e4")
      return {
        ...e,
        date,
        pending,
        actions: [
          { id: "open", label: "Open", tone: "neutral" as const, pending, onPress: press },
          { id: "dup", label: "Duplicate", tone: "neutral" as const, pending, onPress: press },
          { id: "del", label: "Delete", tone: "danger" as const, pending, onPress: () => remove(e.id) },
        ],
      };
    return { ...e, date, pending, actions: undefined };
  });
  const days = calendarDays(monthGridDates(CALENDAR_TODAY), CALENDAR_TODAY, withActions).map((d) => ({
    ...d,
    entries: d.entries.map((e) => {
      const w = withActions.find((x) => x.id === e.id);
      return { ...e, content: entryContent(e.title, e.detail), ...(w?.actions ? { actions: w.actions } : {}) };
    }),
  }));
  return (
    <Calendar
      label={id}
      title={monthTitle(CALENDAR_TODAY)}
      mode="month"
      modes={[{ mode: "month", label: "Month" }, { mode: "week", label: "Week" }]}
      weekdays={calendarWeekdays}
      days={days}
      legend={[...calendarLegend]}
      loading={false}
      onModeChange={() => undefined}
      onPrevious={() => undefined}
      onNext={() => undefined}
      onToday={() => undefined}
      onMove={(entryId, date) => setMoves((m) => ({ ...m, [entryId]: date }))}
    />
  );
}

const LAYOUT_ANCHORS = [
  "field-frame-errors",
  "field-frame-clean",
  "section-titled",
  "section-untitled",
  "button-primary-enabled",
  "button-primary-disabled",
  "button-primary-danger",
  "button-secondary-enabled",
  "button-secondary-disabled",
  "table-empty",
  "table-loading",
  "table-few-rows",
  "table-many-rows-long-text",
  "table-sort-none",
  "table-sort-asc",
  "table-sort-desc",
  "table-actions-one",
  "table-actions-several",
  "table-actions-pending",
  "actions-dialog-confirm",
  "actions-dialog-reason",
  "actions-dialog-refused",
  "actions-dialog-stale",
  "error-summary-one",
  "error-summary-many",
  "tabs-two",
  "tabs-many",
  "panel-titled",
  "panel-untitled",
  "count-small",
  "count-large",
  "count-loading",
  "series-table",
  "series-empty",
  "series-partial",
  "series-bar",
  "series-bar-many",
  "series-bar-weekly",
  "series-line-weekly",
  "series-bar-weekly-phone",
  "series-line-weekly-phone",
  "series-bar-weekly-two",
  "series-line-weekly-max",
  "series-bar-numbered",
  "series-bar-weekly-narrow",
  "series-bar-wide-range",
  "series-bar-loading",
  "series-bar-phone",
  "series-line",
  "series-line-sum",
  "series-line-single",
  "series-line-many",
  "series-line-loading",
  "series-line-phone",
  "calendar-month-empty",
  "calendar-month-busy",
  "calendar-month-today",
  "calendar-week",
  "calendar-3day",
  "calendar-3day-thursday",
  "calendar-5day",
  "calendar-one-mode",
  "calendar-phone-agenda",
  "calendar-phone-earlier-fold",
  "calendar-today-liststart-desktop",
  "calendar-phone-3day",
  "calendar-phone-5day",
  "calendar-phone-sticky-agenda",
  "calendar-phone-sticky-hosted",
  "calendar-phone-strip-hosted",
  "calendar-movable",
  "calendar-actions",
  "calendar-done",
  "board-columns",
  "board-empty-column",
  "board-many-cards",
  "board-many-columns",
  "board-group-by",
  "board-one-grouping",
  "board-loading",
  "board-movable",
  "board-two-boards",
  "board-actions",
  "board-done",
  "board-phone",
  "board-move-long-title",
  "board-read-only",
  "pager-middle",
  "pager-first",
  "pager-last",
  "pager-info-wrap",
  "pager-registry-middle",
  "pager-registry-ends",
  "pager-registry-cursor",
  "pager-registry-phone",
  "chips-row",
  "chips-row-all-lit",
  "chips-row-phone",
  "batch-composer",
  "checklist-rows",
  "check-primitive",
  "stress-table-300",
  "stress-table-empty",
  "stress-board-300",
  "stress-series-300-table",
  "stress-series-300-bar",
  "stress-series-300-bar-phone",
  "stress-series-0",
  "stress-text-120",
  "stress-text-word40",
  "stress-textarea-120",
  "stress-text-display-120",
  "stress-text-display-word40",
  "stress-text-display-empty",
  "stress-tags-300",
  "stress-tags-300-phone",
  "stress-tags-empty",
  "stress-reference-120",
  "stress-reference-display-word40",
  "stress-reference-display-120",
  "stress-button-120",
  "stress-button-word40",
  "stress-tabs-long-titles",
  "stress-chips-30",
  "stress-pager-long-info",
  "stress-count-long-label",
  "stress-count-zero",
  "stress-error-summary-120",
  "stress-error-summary-0",
  "stress-panel-titles",
  "stress-dialog-long-form",
  "stress-overflow-wrap-word",
] as const;

const FIELD_STATES = ["empty", "filled", "required", "invalid", "display-value", "display-empty"] as const;
const FIELD_TYPES: readonly FieldType[] = ["text", "number", "boolean", "select", "date", "reference"];

/**
 * Plays the renderer for the confirmation state: message plus the two
 * Buttons; the component under test supplies only the modal behaviour.
 */
function DialogConfirmDemo({ subject }: { subject?: string } = {}): ReactNode {
  const [open, setOpen] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  return (
    <>
      <button type="button" onClick={() => { setResult(null); setOpen(true); }}>
        Open confirmation
      </button>{" "}
      <span aria-live="polite">{result === null ? "" : `closed via ${result}`}</span>
      {open ? (
        <Dialog label="Delete record?" onClose={() => { setResult("dismissed"); setOpen(false); }}>
          <p>Deleting is permanent. The record and its comments go with it.</p>
          {subject === undefined ? null : <p data-yadad-confirm-subject="">{subject}</p>}
          <Button label="Cancel" type="button" variant="secondary" disabled={false} onPress={() => { setResult("Cancel"); setOpen(false); }} />
          <Button label="Confirm" type="button" variant="primary" disabled={false} onPress={() => { setResult("Confirm"); setOpen(false); }} />
        </Dialog>
      ) : null}
    </>
  );
}

/**
 * Plays the renderer for the dialog group: owns the open state, composes the
 * content (message, an editable input field, ErrorSummary, Cancel + Confirm
 * Buttons — Cancel secondary, Confirm primary), and records which gesture
 * closed it. The component under test never builds any of this content.
 */
function DialogDemo(): ReactNode {
  const [open, setOpen] = useState(false);
  const [lastClose, setLastClose] = useState<string | null>(null);
  const [name, setName] = useState("");
  const invalid = name === "";
  const errors = invalid ? [requiredError("/title")] : [];
  const close = (reason: string): void => {
    setOpen(false);
    setLastClose(reason);
  };
  if (TextEntry === undefined) return <p>not wired: text</p>;
  return (
    <>
      <button type="button" onClick={() => { setName(""); setOpen(true); }}>
        Open dialog
      </button>{" "}
      <span aria-live="polite">{lastClose === null ? "" : `closed via ${lastClose}`}</span>
      {open ? (
        <Dialog label="Name the new record?" onClose={() => close("Escape or a background press")}>
          <p>Every close gesture routes through the renderer&apos;s onClose.</p>
          <FieldFrame inputId="dialog-demo-name" errorId="dialog-demo-name-errors" label="Title" required errors={errors}>
            <Host
              component={TextEntry.Input as unknown as (props: FieldInputProps<"text">) => ReactNode}
              props={{
                inputId: "dialog-demo-name",
                field: samples.text.field,
                value: name || undefined,
                onChange: (v: string | undefined) => { setName(v ?? ""); },
                invalid,
                ...(invalid ? { describedBy: "dialog-demo-name-errors" } : {}),
              }}
            />
          </FieldFrame>
          {invalid ? <ErrorSummary id="dialog-demo-errors" errors={errors} /> : null}
          <Button label="Cancel" type="button" variant="secondary" disabled={false} onPress={() => close("Cancel")} />
          <Button label="Confirm" type="button" variant="primary" disabled={false} onPress={() => close("Confirm")} />
        </Dialog>
      ) : null}
    </>
  );
}

/**
 * Card 34a (plan §1 V11): one stress block per component the gallery can
 * stress — a 120-character label, a 40-character unbroken word, 300 items,
 * and 0 items. The layout-audit probe walks every `.state` in the page, so
 * these blocks are probed at 1280/390/320 in light and dark like everything
 * else. Generic labels only: this repo is public.
 */
function StressStates(): ReactNode {
  const textEntry = baseRegistry.fields.text;
  const tagsEntry = baseRegistry.fields.tags;
  const refEntry = baseRegistry.fields.reference;
  const stressRows = stressTableRows(300);
  // Each rendered table needs its own header ids — the two stress tables
  // (300 rows + empty) render at once, so the builder takes a prefix.
  const stressColumns = (prefix: string) => [
    { id: "day", headerId: `${prefix}-col-day`, label: "Day", sortable: true },
    { id: "weight", headerId: `${prefix}-col-weight`, label: "Weight", sortable: true },
    { id: "note", headerId: `${prefix}-col-note`, label: "Note", sortable: false },
  ];
  const stressBoardColumns: BoardColumn<ReactNode>[] = Array.from({ length: 8 }, (_, c) =>
    boardColumn(
      `vs:${c}`,
      c === 0 ? STRESS_LABEL_120 : c === 1 ? STRESS_WORD_40 : `Column ${c + 1}`,
      Array.from({ length: 12 }, (_, i) => {
        const n = c * 12 + i + 1;
        const title = i === 0 ? STRESS_LABEL_120 : i === 1 ? STRESS_WORD_40 : `Task ${n}`;
        return boardCard(n, title, `Owner: person ${(n % 3) + 1}`, `Due: 2026-11-${String((n % 28) + 1).padStart(2, "0")}`);
      }),
    ),
  );
  return (
    <section id="group-stress">
      <h2>stress (V11): 120-char label · 40-char word · 300 items · 0 items</h2>
      {state("stress-table-300", "table: 300 rows, a 120-char cell and a 40-char unbroken word inside", <TableComponent caption="Sets (stress, 300 rows)" columns={[...stressColumns("g-st300")]} rows={stressRows} onSort={() => {}} empty="No sets yet" />)}
      {state("stress-table-empty", "table: 0 rows (the empty state under the same columns)", <Table caption="Sets (stress, empty)" columns={[...stressColumns("g-st0")]} rows={[]} onSort={() => {}} empty="No sets yet" />)}
      {state("stress-board-300", "board: 300 cards across 8 columns (column 1 carries the 120-char label, column 2 the word)", <Board label="Tasks (stress, 300 cards)" groupChoices={[{ field: "status", label: "Status" }]} groupField="status" columns={stressBoardColumns} loading={false} onGroupBy={() => {}} />)}
      {state("stress-series-300-table", "series table: 300 groups (every tenth a 120-char label, every seventh the word)", <Series label="Sets per week (stress)" display="table" groups={stressSeriesGroups(300)} skipped={0} loading={false} measureLabel="Sum of sets" aggregation="sum" />)}
      {state("stress-series-300-bar", "series bars: 300 groups — labels thin out, the chart must still fit", <Series label="Sets per week (stress, bars)" display="bar" groups={stressSeriesGroups(300)} skipped={0} loading={false} measureLabel="Sum of sets" aggregation="sum" />)}
      {state("stress-series-300-bar-phone", "series bars: 300 groups in the 320px phone frame", <div className="phone-frame" style={{ inlineSize: "320px" }}><Series label="Sets per week (stress, phone)" display="bar" groups={stressSeriesGroups(300)} skipped={0} loading={false} measureLabel="Sum of sets" aggregation="sum" /></div>)}
      {state("stress-series-0", "series: 0 groups (the empty shape)", <Series label="Sets per week (stress, empty)" display="table" groups={[]} skipped={0} loading={false} measureLabel="Sum of sets" aggregation="sum" />)}
      {textEntry === undefined ? (
        <p>not wired: text</p>
      ) : (
        <>
          {state("stress-text-120", "text input: a 120-char value", <Host component={textEntry.Input as unknown as (props: FieldInputProps<"text">) => ReactNode} props={{ inputId: "g-st-text-120", field: samples.text.field, value: STRESS_LABEL_120, onChange: () => {}, invalid: false }} />)}
          {state("stress-text-word40", "text input: a 40-char unbroken word", <Host component={textEntry.Input as unknown as (props: FieldInputProps<"text">) => ReactNode} props={{ inputId: "g-st-text-word", field: samples.text.field, value: STRESS_WORD_40, onChange: () => {}, invalid: false }} />)}
          {state("stress-textarea-120", "textarea: a 120-char value with the word on its own line", <Host component={textEntry.Input as unknown as (props: FieldInputProps<"text">) => ReactNode} props={{ inputId: "g-st-textarea-120", field: { ...samples.text.field, multiline: true, maxLength: 4000 }, value: `${STRESS_LABEL_120}\n${STRESS_WORD_40}`, onChange: () => {}, invalid: false }} />)}
          {state("stress-text-display-120", "text display: 120-char value", <Host component={textEntry.Display as (props: FieldDisplayProps<"text">) => ReactNode} props={{ field: samples.text.field, value: STRESS_LABEL_120 }} />)}
          {state("stress-text-display-word40", "text display: 40-char unbroken word", <Host component={textEntry.Display as (props: FieldDisplayProps<"text">) => ReactNode} props={{ field: samples.text.field, value: STRESS_WORD_40 }} />)}
          {state("stress-text-display-empty", "text display: 0 characters", <Host component={textEntry.Display as (props: FieldDisplayProps<"text">) => ReactNode} props={{ field: samples.text.field, value: undefined }} />)}
        </>
      )}
      {tagsEntry === undefined ? (
        <p>not wired: tags</p>
      ) : (
        <>
          {state("stress-tags-300", "tags display: 300 chips (every tenth the 120-char label, every seventh the word)", <Host component={tagsEntry.Display as (props: FieldDisplayProps<"tags">) => ReactNode} props={{ field: samples.tags.field, value: stressTags(300) }} />)}
          {state("stress-tags-300-phone", "tags display: 300 chips in the 320px phone frame (the row wraps, never side-scrolls)", <div className="phone-frame" style={{ inlineSize: "320px" }}><Host component={tagsEntry.Display as (props: FieldDisplayProps<"tags">) => ReactNode} props={{ field: samples.tags.field, value: stressTags(300) }} /></div>)}
          {state("stress-tags-empty", "tags display: 0 chips", <Host component={tagsEntry.Display as (props: FieldDisplayProps<"tags">) => ReactNode} props={{ field: samples.tags.field, value: [] }} />)}
        </>
      )}
      {refEntry === undefined ? (
        <p>not wired: reference</p>
      ) : (
        <>
          {state("stress-reference-120", "reference input: the open list carries a 120-char option and a 40-char word option", <Field type="reference" value="s1" idPrefix="g-st-reference-120" extras={{ options: { status: "ready", options: stressReferenceOptions, more: false } }} />)}
          {state("stress-reference-display-word40", "reference display: the 40-char word label", <Host component={refEntry.Display as (props: FieldDisplayProps<"reference">) => ReactNode} props={{ field: samples.reference.field, value: "s2", label: STRESS_WORD_40, status: "found" }} />)}
          {state("stress-reference-display-120", "reference display: the 120-char label", <Host component={refEntry.Display as (props: FieldDisplayProps<"reference">) => ReactNode} props={{ field: samples.reference.field, value: "s1", label: STRESS_LABEL_120, status: "found" }} />)}
        </>
      )}
      {state("stress-button-120", "button: a 120-char label wraps inside the button", <Button label={STRESS_LABEL_120} type="button" variant="primary" disabled={false} />)}
      {state("stress-button-word40", "button: a 40-char unbroken label", <Button label={STRESS_WORD_40} type="button" variant="secondary" disabled={false} />)}
      {state("stress-tabs-long-titles", "tabs: ten tabs, one carrying the 120-char label and one the word (the list is the allowed scroller)", <Tabs label="Dashboard (stress)" tabs={[{ id: "s1", title: STRESS_LABEL_120 }, { id: "s2", title: STRESS_WORD_40 }, ...Array.from({ length: 8 }, (_, i) => ({ id: `t${i}`, title: `Tab ${i + 1}` }))]} selected="s1" onSelect={() => {}} panel={<p>Panel for the 120-character tab.</p>} />)}
      {state("stress-chips-30", "chips row: 30 saved filters, the first the 120-char label, the second the word", <ChipRow label="Saved filters (stress)">{stressChips(30).map((c, i) => <Chip key={c} label={c} pressed={i === 0} onPress={() => {}} />)}</ChipRow>)}
      {state("stress-pager-long-info", "pager: a 120-char info string beside the buttons", <Pager hasPrev hasNext info={STRESS_LABEL_120} onFirst={() => {}} onPrev={() => {}} onNext={() => {}} />)}
      {state("stress-count-long-label", "count: a 120-char label and a 40-char unbroken label", <div style={{ display: "grid", gap: "0.75rem" }}><Count label={STRESS_LABEL_120} value={4} /><Count label={STRESS_WORD_40} value={1234567} /></div>)}
      {state("stress-count-zero", "count: value 0 (a 0-value must still paint its number)", <Count label="Empty sessions" value={0} />)}
      {state("stress-error-summary-120", "error-summary: 30 errors, the first the 120-char message, the second the word", <ErrorSummary id="g-st-errors" errors={Array.from({ length: 30 }, (_, i) => (i === 0 ? { path: "/a", code: "invalid-value", message: STRESS_LABEL_120, hint: "Shorten the text and try again." } : i === 1 ? { path: "/b", code: "invalid-value", message: STRESS_WORD_40, hint: "Break the word into pieces." } : { path: `/f${i}`, code: "invalid-value", message: `Field ${i} must be a multiple of 2.5.`, hint: "Round to the nearest 2.5." }))} />)}
      {state("stress-error-summary-0", "error-summary: 0 errors (the region renders nothing, not a stray heading)", <ErrorSummary id="g-st-errors-none" errors={[]} />)}
      {state("stress-panel-titles", "panel + section: the 120-char and 40-char titles", <div style={{ display: "grid", gap: "0.75rem" }}><Panel title={STRESS_LABEL_120}><p>Body under the long title.</p></Panel><Panel title={STRESS_WORD_40}><p>Body under the word title.</p></Panel><Section id="g-st-section-long" title={STRESS_LABEL_120}><p>Inside the long-titled section.</p></Section></div>)}
      {state("stress-dialog-long-form", "dialog (static): a 120-char heading, the word as the subject, a long error", <DialogComponent label={STRESS_LABEL_120} onClose={() => {}} modal={false}>
        <p>{STRESS_WORD_40}</p>
        <ErrorSummary id="g-st-dialog-errors" errors={[{ path: "/title", code: "invalid-value", message: STRESS_LABEL_120, hint: "Shorten the title and try again." }]} />
        <p>
          <Button label={STRESS_WORD_40} type="button" variant="secondary" disabled={false} />{" "}
          <Button label="Confirm" type="button" variant="primary" disabled={false} />
        </p>
      </DialogComponent>)}
      {state("stress-overflow-wrap-word", "unbreakable-word guards (card 34a regressions): a panel whose title is the word (it breaks, the panel never side-scrolls) and a dialog whose confirm button label is the word (it breaks, the body never side-scrolls)", <div style={{ display: "grid", gap: "0.75rem" }}>
        <Panel title={STRESS_WORD_40}><p>Body under the word title.</p></Panel>
        <DialogComponent label="Name the record?" onClose={() => {}} modal={false}>
          <p>The word label must break inside its button.</p>
          <p>
            <Button label="Cancel" type="button" variant="secondary" disabled={false} />{" "}
            <Button label={STRESS_WORD_40} type="button" variant="primary" disabled={false} />
          </p>
        </DialogComponent>
      </div>)}
    </section>
  );
}

/**
 * The docs README hero (card 34b): several components composed the way a host
 * page composes them — a field frame, a table with its pager, a board, a
 * count widget — so the README shows the set together, not one component at a
 * time. `gallery/shoot.ts` screenshots `#hero-page` directly (not a `.state`
 * box) for `README.md`'s hero picture; the same fixtures back the per-component pages.
 */
function HeroStates(): ReactNode {
  return (
    <section id="group-hero">
      <h2>hero (docs README)</h2>
      {/* max 1212px = the board's exact four-column width: 8px scroller padding
          + 4 × 290px columns (18rem + 1px borders) + 3 × 12px gaps + 8px. The
          hero shrinks with the viewport so the page never scrolls sideways. */}
      <div id="hero-page" style={{ display: "grid", gap: "1rem", inlineSize: "100%", maxInlineSize: "1212px" }}>
        {/* Two columns where there is room for both, else one under the other:
            a fixed first track left the table a few pixels wide on a phone and
            pushed the page sideways. */}
        <div style={{ display: "flex", flexWrap: "wrap", gap: "1rem", alignItems: "flex-start" }}>
          <div style={{ flex: "1 1 min(420px, 100%)", minInlineSize: 0, maxInlineSize: "420px" }}>
            <Panel title="Session">
              <div style={{ display: "grid", gap: "0.75rem" }}>
                <Field type="text" value="Ada" idPrefix="g-hero-text" />
                <Field type="number" value={102.5} idPrefix="g-hero-number" />
                <Field type="boolean" value={true} idPrefix="g-hero-boolean" />
                <Button label="Save" type="button" variant="primary" disabled={false} onPress={() => {}} />
              </div>
            </Panel>
          </div>
          <div style={{ flex: "999 1 min(280px, 100%)", minInlineSize: 0, display: "grid", gap: "0.5rem" }}>
            <Count label="Working sets" value={4} />
            <Table
              caption="Sets"
              columns={[
                { id: "day", headerId: "g-hero-col-day", label: "Day", sortable: true },
                { id: "weight", headerId: "g-hero-col-weight", label: "Weight", sortable: false },
              ]}
              rows={[
                { id: "r1", cells: ["2026-10-04", "100 kg"] },
                { id: "r2", cells: ["2026-10-03", "95 kg"] },
                { id: "r3", cells: ["2026-10-02", "90 kg"] },
              ]}
              onSort={() => {}}
              empty="No sets yet"
            />
            <Pager hasPrev={false} hasNext={false} info="1–3 of 3" onFirst={() => {}} onPrev={() => {}} onNext={() => {}} />
          </div>
        </div>
        <BoardHarness id="Tasks (hero)" openable />
      </div>
    </section>
  );
}

export default function App(): ReactNode {
  const [mode, setMode] = useState<"light" | "dark" | "stress" | "brand">("light");
  const [textScale, setTextScale] = useState<"100" | "200">("100");

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: themeToCss(THEMES[mode]) }} />
      {mode === "brand" ? (
        <style dangerouslySetInnerHTML={{ __html: brandOverridesCss }} />
      ) : null}
      <div className="gallery">
        <h1>yadad base component gallery</h1>
        <nav aria-label="Controls" className="controls">
          <span>
            Theme:{" "}
            <button type="button" aria-pressed={mode === "light"} onClick={() => setMode("light")}>
              light
            </button>{" "}
            <button type="button" aria-pressed={mode === "dark"} onClick={() => setMode("dark")}>
              dark
            </button>{" "}
            <button type="button" aria-pressed={mode === "stress"} onClick={() => setMode("stress")}>
              stress
            </button>{" "}
            <button type="button" aria-pressed={mode === "brand"} onClick={() => setMode("brand")}>
              brand
            </button>
          </span>
          <span>
            Text:{" "}
            <button
              type="button"
              aria-pressed={textScale === "100"}
              onClick={() => {
                setTextScale("100");
                applyTextScale("100");
              }}
            >
              100%
            </button>{" "}
            <button
              type="button"
              aria-pressed={textScale === "200"}
              onClick={() => {
                setTextScale("200");
                applyTextScale("200");
              }}
            >
              200%
            </button>
          </span>
        </nav>
        <nav aria-label="States" className="toc">
          <details open>
            <summary>all states</summary>
            <ul>
              {FIELD_TYPES.map((t) => (
                <li key={t}>
                  <a href={`#group-${t}`}>{t}</a>:{" "}
                  {FIELD_STATES.map((s) => (
                    <a key={s} href={`#${t}-${s}`}>
                      {s}
                    </a>
                  ))}
                </li>
              ))}
              <li>
                layout: {LAYOUT_ANCHORS.map((s) => (
                  <a key={s} href={`#${s}`}>
                    {s}
                  </a>
                ))}
              </li>
            </ul>
          </details>
        </nav>

        <FieldGroup type="text" />
        <TextDiffStates />
        <TextMaxLengthStates />
        <NumberStates />
        <NumberTextStates />
        <FieldGroup type="number" />
        <FieldGroup type="boolean" />
        {state("check-primitive", "the internal Check primitive (card 31b): square and circle, checked/unchecked/locked — one --yadad-check-* surface paints every completion box", <CheckStates />)}
        {state("check-consumers", "card 31c: calendar done, board done and a boolean field side by side under one --yadad-check-* surface (circle here) — the two 22px boxes agree; the boolean keeps its documented thumb-sized default", <CheckConsumers />)}
        <FieldGroup type="select" />
        <SelectStates />
        <FieldGroup type="date" />
        <FieldGroup type="datetime" />
        <DatetimeStates />
        <FieldGroup type="reference" />
        <ReferenceStates />
        <FieldGroup type="time" />
        <FieldGroup type="tags" />
        <TagsStates />

        <HeroStates />

        <section id="group-field-frame">
          <h2>field-frame</h2>
          {state("field-frame-errors", "with errors", <Field type="text" value={undefined} errors={[requiredError("/name")]} idPrefix="g-frame-errors" />)}
          {state("field-frame-clean", "without errors", <Field type="text" value="Ada" idPrefix="g-frame-clean" />)}
        </section>

        <section id="group-section">
          <h2>section</h2>
          {state(
            "section-titled",
            "with a title",
            <Section id="g-section-titled" title="Details">
              <p>Inside the titled section.</p>
            </Section>,
          )}
          {state(
            "section-untitled",
            "without a title",
            <Section id="g-section-untitled">
              <p>Inside the untitled section.</p>
            </Section>,
          )}
        </section>

        <section id="group-button">
          <h2>button</h2>
          {state("button-primary-enabled", "primary, enabled", <Button label="Save" type="button" variant="primary" disabled={false} />)}
          {state("button-primary-disabled", "primary, disabled", <Button label="Save" type="button" variant="primary" disabled onPress={() => {}} />)}
          {state("button-primary-danger", "primary, tone=danger (an action confirm's destructive button)", <Button label="Delete" type="button" variant="primary" tone="danger" disabled={false} />)}
          {state("button-secondary-enabled", "secondary, enabled", <Button label="Cancel" type="button" variant="secondary" disabled={false} />)}
          {state("button-secondary-disabled", "secondary, disabled", <Button label="Cancel" type="button" variant="secondary" disabled onPress={() => {}} />)}
        </section>

        <section id="group-table">
          <h2>table</h2>
          {state(
            "table-empty",
            "empty",
            <Table
              caption="Sets (empty)"
              columns={[
                { id: "day", headerId: "g-e-col-day", label: "Day", sortable: true },
                { id: "weight", headerId: "g-e-col-weight", label: "Weight", sortable: false },
              ]}
              rows={[]}
              onSort={() => {}}
              empty="No sets yet"
            />,
          )}
          {state("table-few-rows", "a few rows", <TableState caption="Sets (a few rows)" idPrefix="g-few" />)}
          {state("table-loading", "loading: skeleton rows hold the column geometry (card 15e)", <TableState caption="Sets (loading)" idPrefix="g-load" loading />)}
          {state("table-many-rows-long-text", "many rows and long cell text", <TableState caption="Sets (many rows)" many idPrefix="g-many" />)}
          {state(
            "table-two-col-phone",
            "a short two-column table on a phone (320px frame): one line a row where it fits; the caption is the calendar page's table title — card 58",
            <div className="phone-frame" style={{ inlineSize: "320px" }}>
              <TableComponent
                caption="Sets on the selected day"
                columns={[
                  { id: "item", headerId: "g-twocol-col-item", label: "Item", sortable: false },
                  { id: "count", headerId: "g-twocol-col-count", label: "Count", sortable: false },
                ]}
                rows={[
                  { id: "r1", cells: ["Squats", "12"] },
                  { id: "r2", cells: ["Bench press", "8"] },
                  { id: "r3", cells: ["Deadlift", "5"] },
                ]}
                onSort={() => {}}
                empty="No sets yet"
              />
            </div>,
          )}
          <TableSortStates />
          <TableGroupStates />
          <TableActionsStates />
          <TableSqueezeStates />
        </section>

        <section id="group-error-summary">
          <h2>error-summary</h2>
          {state("error-summary-one", "one error", <ErrorSummary id="g-errors-one" errors={[requiredError("/name")]} />)}
          {state(
            "error-summary-many",
            "several errors",
            <ErrorSummary
              id="g-errors-many"
              errors={[
                requiredError("/name"),
                invalidError("/weight", "Weight must be a multiple of 2.5."),
                { path: "/day", code: "invalid-value", message: "Day is outside the allowed range.", hint: "Pick a day between 2026-01-01 and 2026-12-31." },
              ]}
            />,
          )}
        </section>

        <section id="group-tabs">
          <h2>tabs</h2>
          {state("tabs-two", "two tabs", <TabsState />)}
          {state("tabs-many", "many tabs", <TabsState many />)}
        </section>

        <section id="group-panel">
          <h2>panel</h2>
          {state(
            "panel-titled",
            "with a title",
            <Panel title="Working sets">
              <p>Widget body inside a titled panel.</p>
            </Panel>,
          )}
          {state(
            "panel-untitled",
            "without a title",
            <Panel>
              <p>Widget body inside an untitled panel.</p>
            </Panel>,
          )}
        </section>

        <section id="group-count">
          <h2>count</h2>
          {state("count-small", "a small number", <Count label="Working sets" value={4} />)}
          {state("count-large", "a large number", <Count label="Total reps this year" value={1234567} />)}
          {state("count-loading", "loading (no value)", <Count label="Working sets" value={undefined} />)}
        </section>

        <section id="group-series">
          <h2>series</h2>
          {state(
            "series-table",
            "twelve weeks of groups (every fourth a gap bucket)",
            <Series label="Sets per week" display="table" groups={seriesWeekGroups(12)} skipped={0} loading={false} measureLabel="Sum of sets" aggregation="sum" />,
          )}
          {state(
            "series-empty",
            "loaded with no groups",
            <Series label="Sets per week" display="table" groups={[]} skipped={0} loading={false} measureLabel="Sum of sets" aggregation="sum" />,
          )}
          {state(
            "series-partial",
            "the read stopped at the record ceiling (5000 of 9000) with 3 records ungroupable",
            <Series label="Sets per week" display="table" groups={seriesWeekGroups(6)} skipped={3} partial={{ read: 5000, total: 9000 }} loading={false} measureLabel="Sum of sets" aggregation="sum" />,
          )}
          {state(
            "series-bar",
            "twelve weeks as bars, every fourth a gap bucket (a gap is a dash, not a zero)",
            <Series label="Sets per week" display="bar" groups={seriesWeekGroups(12)} skipped={0} loading={false} measureLabel="Sum of sets" aggregation="sum" />,
          )}
          {state(
            "series-bar-many",
            "sixty groups: bars crowd and the x labels thin out",
            <Series label="Sets per week" display="bar" groups={seriesWeekGroups(60)} skipped={0} loading={false} measureLabel="Sum of sets" aggregation="sum" />,
          )}
          {state(
            "series-bar-weekly",
            "twelve weekly labels, too wide for every bar: every few are drawn, the first and last always",
            <Series label="Sets per week" display="bar" groups={seriesShortWeeks(12)} skipped={0} loading={false} measureLabel="Sum of sets" aggregation="sum" />,
          )}
          {state(
            "series-line-weekly",
            "the same weekly labels under a line",
            <Series label="Sets per week" display="line" groups={seriesShortWeeks(12)} skipped={0} loading={false} measureLabel="Sum of sets" aggregation="sum" />,
          )}
          {state(
            "series-bar-weekly-phone",
            "phone frame: weekly labels thin further",
            <div className="phone-frame">
              <Series label="Sets per week" display="bar" groups={seriesShortWeeks(12)} skipped={0} loading={false} measureLabel="Sum of sets" aggregation="sum" />
            </div>,
          )}
          {state(
            "series-line-weekly-phone",
            "phone frame: weekly labels under a line",
            <div className="phone-frame">
              <Series label="Sets per week" display="line" groups={seriesShortWeeks(12)} skipped={0} loading={false} measureLabel="Sum of sets" aggregation="sum" />
            </div>,
          )}
          {state(
            "series-bar-weekly-two",
            "two weeks: both labels, clear of each other",
            <Series label="Sets per week" display="bar" groups={seriesShortWeeks(2)} skipped={0} loading={false} measureLabel="Sum of sets" aggregation="sum" />,
          )}
          {state(
            "series-line-weekly-max",
            "two hundred weeks, the most the engine sends",
            <Series label="Sets per week" display="line" groups={seriesShortWeeks(200)} skipped={0} loading={false} measureLabel="Sum of sets" aggregation="sum" />,
          )}
          {state(
            "series-bar-numbered",
            "short labels that fit are all drawn",
            <div className="phone-frame">
              <Series label="Sets per week" display="bar" groups={seriesNumbered(12)} skipped={0} loading={false} measureLabel="Sum of sets" aggregation="sum" />
            </div>,
          )}
          {state(
            "series-bar-weekly-narrow",
            "too narrow for two labels: only the last is drawn",
            <div style={{ inlineSize: "11rem", maxInlineSize: "100%" }}>
              <Series label="Sets per week" display="bar" groups={seriesShortWeeks(12)} skipped={0} loading={false} measureLabel="Sum of sets" aggregation="sum" />
            </div>,
          )}
          {state(
            "series-bar-wide-range",
            "large and negative values: the axis fits its longest number and goes below zero",
            <div className="phone-frame">
              <Series label="Profit per month" display="bar" groups={seriesWideRange()} skipped={0} loading={false} measureLabel="Sum of profit" aggregation="sum" />
            </div>,
          )}
          {state(
            "series-bar-loading",
            "loading holds the chart shape with a skeleton block",
            <Series label="Sets per day" display="bar" groups={[]} skipped={0} loading measureLabel="Sum of sets" aggregation="sum" />,
          )}
          {state(
            "series-bar-phone",
            "phone frame (390px container): twelve weeks of bars, coarser ticks",
            <div className="phone-frame">
              <Series label="Sets per week" display="bar" groups={seriesWeekGroups(12)} skipped={0} loading={false} measureLabel="Sum of sets" aggregation="sum" />
            </div>,
          )}
          {state(
            "series-line",
            "twenty-six weeks as an avg measure with two gap buckets: the axis fits the data (lowest tick above zero) and the line breaks at each gap",
            <Series label="Weight per week" display="line" groups={seriesMonthLine()} skipped={0} loading={false} measureLabel="Avg of weight" aggregation="avg" />,
          )}
          {state(
            "series-line-sum",
            "the same shape as a sum measure: the axis is anchored at zero (bars and sum-lines share the rule)",
            <Series label="Sets per week" display="line" groups={seriesWeekGroups(12)} skipped={0} loading={false} measureLabel="Sum of sets" aggregation="sum" />,
          )}
          {state(
            "series-line-single",
            "one group only: a lone point has no line to sit on, so the dot alone must make it visible",
            <Series label="Weight per week" display="line" groups={seriesSingleGroup()} skipped={0} loading={false} measureLabel="Avg of weight" aggregation="avg" />,
          )}
          {state(
            "series-line-many",
            "sixty groups: the line crowds and the x labels thin out",
            <Series label="Weight per week" display="line" groups={seriesWeekLine(60)} skipped={0} loading={false} measureLabel="Avg of weight" aggregation="avg" />,
          )}
          {state(
            "series-line-loading",
            "loading holds the chart shape with a skeleton block",
            <Series label="Weight per week" display="line" groups={[]} skipped={0} loading measureLabel="Avg of weight" aggregation="avg" />,
          )}
          {state(
            "series-line-phone",
            "phone frame (390px container): twelve weeks of line, coarser ticks",
            <div className="phone-frame">
              <Series label="Weight per week" display="line" groups={seriesWeekLine(12)} skipped={0} loading={false} measureLabel="Avg of weight" aggregation="avg" />
            </div>,
          )}
        </section>

        <section id="group-pager">
          <h2>pager</h2>
          {state(
            "pager-middle",
            "middle page: First, Previous and Next all live, count in the middle",
            <Pager hasPrev hasNext info="32–63 of 148" onFirst={() => {}} onPrev={() => {}} onNext={() => {}} />,
          )}
          {state(
            "pager-first",
            "first page: First and Previous disabled",
            <Pager hasPrev={false} hasNext info="1–31 of 148" onPrev={() => {}} onNext={() => {}} />,
          )}
          {state(
            "pager-last",
            "last page: Next disabled",
            <Pager hasPrev hasNext={false} info="124–148 of 148" onFirst={() => {}} onPrev={() => {}} />,
          )}
          {state(
            "pager-info-wrap",
            "long info text at narrow width wraps under the buttons",
            <div style={{ inlineSize: "16rem" }}>
              <Pager hasPrev hasNext info="Zeigt 1.240 bis 1.271 von 14.112 Einträgen (gefiltert nach Bearbeiter)" onFirst={() => {}} onPrev={() => {}} onNext={() => {}} />
            </div>,
          )}
          <PagerRegistryStates />
          <ComposerStates />
        </section>

        <section id="group-calendar">
          <h2>calendar</h2>
          {state(
            "calendar-month-empty",
            "empty month",
            <CalendarHarness id="Training (empty)" initialMode="month" initialAnchor="2026-12-01" entries={[]} legend={false} />,
          )}
          {state(
            "calendar-month-busy",
            "busy day with overflow (+N more)",
            <CalendarHarness id="Training" initialMode="month" initialAnchor={CALENDAR_TODAY} entries={calendarFixtureEntries} />,
          )}
          {state(
            "calendar-month-cap-4",
            "busy day with maxEntriesPerDay 4 (one hidden, \"+1 more\")",
            <CalendarHarness id="Training (cap 4)" initialMode="month" initialAnchor={CALENDAR_TODAY} entries={calendarFixtureEntries} maxEntriesPerDay={4} />,
          )}
          {state(
            "calendar-month-today",
            "today marked, with a notice",
            <CalendarHarness
              id="Training (today)"
              initialMode="month"
              initialAnchor={CALENDAR_TODAY}
              entries={calendarFixtureEntries}
              notice={<p>Showing the first 2,000 of 2,431 entries.</p>}
            />,
          )}
          {state(
            "calendar-week",
            "week mode",
            <CalendarHarness id="Training (week)" initialMode="week" initialAnchor={CALENDAR_TODAY} entries={calendarFixtureEntries} />,
          )}
          {state(
            "calendar-3day",
            "3-day rolling period (card 33a): one row of 3, headers follow the columns",
            <CalendarHarness id="Training (3-day)" initialMode="3day" initialAnchor="2026-10-19" entries={calendarFixtureEntries} />,
          )}
          {state(
            "calendar-3day-thursday",
            "3-day rolling period starting a Thursday (card 33a): the weekday headers are Thu/Fri/Sat",
            <CalendarHarness id="Training (3-day, Thu)" initialMode="3day" initialAnchor="2026-10-22" entries={calendarFixtureEntries} />,
          )}
          {state(
            "calendar-5day",
            "5-day rolling period (card 33a): one row of 5, nav reads \u201cPrevious 5 days\u201d",
            <CalendarHarness id="Training (5-day)" initialMode="5day" initialAnchor="2026-10-19" entries={calendarFixtureEntries} />,
          )}
          {state(
            "calendar-phone-3day",
            "phone 3-day rolling period (390px container): the normal list, no navigator (card 33a)",
            <div className="phone-frame">
              <CalendarHarness id="Training (phone 3-day)" initialMode="3day" initialAnchor="2026-10-19" entries={calendarFixtureEntries} />
            </div>,
          )}
          {state(
            "calendar-phone-5day",
            "phone 5-day rolling period (390px container): the normal list, no navigator (card 33a)",
            <div className="phone-frame">
              <CalendarHarness id="Training (phone 5-day)" initialMode="5day" initialAnchor="2026-10-19" entries={calendarFixtureEntries} />
            </div>,
          )}
          {state(
            "calendar-one-mode",
            "one mode only (no mode switch)",
            <CalendarHarness id="Travel" initialMode="month" oneModeOnly initialAnchor={CALENDAR_TODAY} entries={calendarFixtureEntries} />,
          )}
          {state(
            "calendar-phone-agenda",
            "phone agenda reflow (390px container)",
            <div className="phone-frame">
              <CalendarHarness id="Training (phone)" initialMode="month" initialAnchor={CALENDAR_TODAY} entries={calendarFixtureEntries} />
            </div>,
          )}
          {state(
            "calendar-phone-earlier-fold",
            "phone agenda with listStart: \"today\" (390px container): the fold is collapsed, today leads, the overdue day is one tap away (card 33b)",
            <div className="phone-frame">
              <CalendarHarness id="Training (phone, earlier fold)" initialMode="month" initialAnchor={CALENDAR_TODAY} entries={calendarFixtureEntries} listStart="today" />
            </div>,
          )}
          {state(
            "calendar-today-liststart-desktop",
            "listStart: \"today\" on the desktop grid (card 33b): ignored entirely — every day renders, no toggle",
            <CalendarHarness id="Training (desktop, today listStart)" initialMode="month" initialAnchor={CALENDAR_TODAY} entries={calendarFixtureEntries} listStart="today" />
          )}
          {state(
            "calendar-phone-sticky-agenda",
            "phone agenda in a 320px-tall scroll host: each day's head pins at the top as the list scrolls under it (card 31e)",
            <div className="phone-frame">
              <div data-yadad-test="cal31e" id="cal31e" className="scroll-host" style={{ blockSize: "320px", overflowY: "auto" }}>
                <CalendarHarness id="Training (sticky agenda)" initialMode="month" initialAnchor={CALENDAR_TODAY} entries={calendarFixtureEntries} />
              </div>
            </div>,
          )}
          {state(
            "calendar-phone-sticky-hosted",
            "the same agenda under a fake 96px pinned host header: --yadad-calendar-sticky-top: 96px holds the day head below it (card 31e)",
            <div className="phone-frame">
              <div data-yadad-test="cal31e-hosted" id="cal31e-hosted" className="scroll-host" style={{ blockSize: "320px", overflowY: "auto", "--yadad-calendar-sticky-top": "96px" } as CSSProperties}>
                <div data-yadad-test="fake-header" style={{ position: "sticky", insetBlockStart: 0, zIndex: 3, blockSize: "96px", display: "flex", alignItems: "center", paddingInline: "var(--yadad-space-2)", fontWeight: 700, background: "var(--yadad-color-surface)", borderBlockEnd: "1px solid var(--yadad-color-border)" }}>
                  yadad
                </div>
                <CalendarHarness id="Training (sticky agenda, hosted header)" initialMode="month" initialAnchor={CALENDAR_TODAY} entries={calendarFixtureEntries} />
              </div>
            </div>,
          )}
          {state(
            "calendar-phone-strip-hosted",
            "the pinned week strip under a fake 96px host header: strip pins at sticky-top, each day's head pins below the strip (D8), and the grabber expands the month — which scrolls away (card 32b)",
            <div className="phone-frame">
              <div data-yadad-test="cal32b-hosted" id="cal32b-hosted" className="scroll-host" style={{ blockSize: "320px", overflowY: "auto", "--yadad-calendar-sticky-top": "96px" } as CSSProperties}>
                <div data-yadad-test="fake-header" style={{ position: "sticky", insetBlockStart: 0, zIndex: 4, blockSize: "96px", display: "flex", alignItems: "center", paddingInline: "var(--yadad-space-2)", fontWeight: 700, background: "var(--yadad-color-surface)", borderBlockEnd: "1px solid var(--yadad-color-border)" }}>
                  yadad
                </div>
                <CalendarHarness id="Training (week strip, hosted header)" initialMode="month" initialAnchor={CALENDAR_TODAY} entries={calendarFixtureEntries} />
              </div>
            </div>,
          )}
          {state(
            "calendar-movable",
            "movable + openable entries (drag or keyboard move; weekend moves are refused, live-announced)",
            <CalendarHarness
              id="Training (movable)"
              initialMode="month"
              initialAnchor={CALENDAR_TODAY}
              entries={calendarFixtureEntries}
              movable
              openable
            />,
          )}
          {state(
            "calendar-done",
            "completion checkbox on every entry (RFC 0008 item 3); every third entry is locked (disabled); never opens or drags the entry",
            <CalendarHarness id="Training (done)" initialMode="month" initialAnchor={CALENDAR_TODAY} entries={calendarFixtureEntries} movable openable doneable />,
          )}
          {state(
            "calendar-actions",
            "record actions on entries (one action: plain button; several: Actions… menu; danger Delete really deletes)",
            <ActionsCalendarHarness id="Training (actions)" />,
          )}
          {state(
            "calendar-chosen",
            "month with a chosen day (six weeks); the legend sits beside its entries; the chosen day is also the busy day (+2 more) — card 58",
            <CalendarHarness id="Training (chosen)" initialMode="month" initialAnchor={CALENDAR_TODAY} entries={calendarFixtureEntries} chosenDay="2026-10-20" />,
          )}
          {state(
            "calendar-reference-colours",
            "an entry whose colour comes from a reference (slot hashed from the record id) agrees with the legend — card 58 point 2",
            <CalendarHarness
              id="Training (reference colours)"
              initialMode="month"
              initialAnchor={CALENDAR_TODAY}
              entries={calendarReferenceEntries}
              legendItems={calendarReferenceLegend}
              chosenDay="2026-10-20"
            />,
          )}
          {state(
            "calendar-phone-grid",
            "phone month grid (phoneLayout \"grid\", 390px container): days with entries and the chosen day are marked, every day a touch target — card 58",
            <div className="phone-frame">
              <CalendarHarness id="Training (phone grid)" initialMode="month" initialAnchor={CALENDAR_TODAY} entries={calendarFixtureEntries} chosenDay="2026-10-20" phoneLayout="grid" />
            </div>,
          )}
          {state(
            "calendar-phone-grid-320",
            "the same grid in a 320px frame: the V2 touch-target numbers",
            <div className="phone-frame" style={{ inlineSize: "320px" }}>
              <CalendarHarness id="Training (phone grid 320)" initialMode="month" initialAnchor={CALENDAR_TODAY} entries={calendarFixtureEntries} chosenDay="2026-10-20" phoneLayout="grid" />
            </div>,
          )}
        </section>
        <section id="group-board">
          <h2>board</h2>
          {state("board-columns", "columns with cards, openable (Enter or click)", <BoardHarness id="Tasks" openable />)}
          {state("board-column-colours", "column colour hints: three from the vocabulary get a dot, one outside it none", <BoardHarness id="Tasks (coloured columns)" coloured />)}
          {state("board-empty-column", "an empty column", <BoardHarness id="Tasks (empty column)" emptyColumn />)}
          {state("board-many-cards", "many cards: each column scrolls on its own", <BoardHarness id="Tasks (many cards)" many openable notice={<p>Showing the first 1,000 of 1,412 cards. Narrow the filter.</p>} />)}
          {state(
            "board-many-columns",
            "many columns: the board scrolls sideways",
            <Board
              label="Tasks (many columns)"
              groupChoices={[{ field: "assignee", label: "Assignee" }]}
              groupField="assignee"
              columns={Array.from({ length: 12 }, (_, i) => boardColumn(`v:u${i}`, `Person ${i + 1}`, i % 3 === 0 ? [] : [boardCard(i, `Task ${i}`, "Due: 2026-11-02")]))}
              loading={false}
              onGroupBy={() => undefined}
            />,
          )}
          {state("board-group-by", "group-by switch (Status / Owner), regroups and announces", <BoardHarness id="Tasks (group by)" columnsBy="owner" openable />)}
          {state(
            "board-one-grouping",
            "one grouping: no picker",
            <Board
              label="Tasks (one grouping)"
              groupChoices={[{ field: "status", label: "Status" }]}
              groupField="status"
              columns={[boardColumn("v:To do", "To do", [boardCard(1, "Task 1")]), boardColumn("empty", "No Status", [])]}
              loading={false}
              onGroupBy={() => undefined}
            />,
          )}
          {state(
            "board-loading",
            "loading: columns without cards",
            <Board
              label="Tasks (loading)"
              groupChoices={[{ field: "status", label: "Status" }]}
              groupField="status"
              columns={STATUS_NAMES.map((n) => boardColumn(`v:${n}`, n, []))}
              loading
              onGroupBy={() => undefined}
            />,
          )}
          {state(
            "board-two-boards",
            "two boards on one page showing the same cards: a move in the second focuses the second board's card",
            <>
              <MovableBoardHarness id="Tasks (first board)" />
              <MovableBoardHarness id="Tasks (second board)" />
            </>,
          )}
          {state(
            "board-movable",
            "movable cards (drag onto a column, or Move to…); every third card is locked; moves into Done are refused",
            <MovableBoardHarness id="Tasks (movable)" />,
          )}
          {state(
            "board-done",
            "completion checkbox on every card (RFC 0008 item 3); every third card is locked (disabled); never opens or drags the card",
            <MovableBoardHarness id="Tasks (done)" doneable />,
          )}
          {state(
            "board-actions",
            "record actions on cards: one button; several in a menu (danger Archive puts the card's actions in flight: disabled + Working...); next to Move to…",
            <ActionsBoardHarness id="Tasks (actions)" />,
          )}
          {state(
            "board-strings-german",
            "every word via the strings prop (card 15a): Wird geladen..., Aktionen…, Verschieben nach…, Gruppieren nach, Keine Karten",
            <GermanBoardHarness id="Aufgaben (deutsch)" />,
          )}
          {state(
            "board-phone",
            "phone layout (390px container): one column at a time, swipe to the next",
            <div className="phone-frame">
              <MovableBoardHarness id="Tasks (phone)" />
            </div>,
          )}
          {state(
            "board-move-long-title",
            "phone layout, very long unbroken card title: the Move to… panel wraps it, stays inside the column and keeps Cancel reachable",
            <div className="phone-frame">
              <MovableBoardHarness id="Tasks (long title)" longTitle />
            </div>,
          )}
          {state(
            "board-hidden-column",
            "hiddenColumns (engine 56b): the empty No status column is hidden, listed in Move to…, and appears as a slim drop target only while a card is dragged",
            <MovableBoardHarness id="Tasks (no-value column)" noValue />,
          )}
          {state(
            "board-hidden-column-phone",
            "phone layout: the hidden No status column appears as a drop target during a touch drag",
            <div className="phone-frame">
              <MovableBoardHarness id="Tasks (no-value column, phone)" noValue />
            </div>,
          )}
          {state("board-read-only", "no onMove (viewer may not edit): no drag, no Move to…", <MovableBoardHarness id="Tasks (read only)" readOnly />)}
        </section>

        <section id="group-dialog">
          <h2>dialog</h2>
          {state(
            "dialog-confirm",
            "a confirmation dialog: the renderer composes the message, Cancel (secondary) and Confirm (primary)",
            <DialogConfirmDemo />,
          )}
          {state(
            "dialog-confirm-subject",
            "a confirmation dialog that names its record: the renderer draws <p data-yadad-confirm-subject> under the message (long, unbroken name wraps)",
            <DialogConfirmDemo subject="Overhead press, strict, from the rack, with a pause at the bottom of every repetition (Unbroken_name_that_has_no_spaces_at_all_to_wrap_on)" />,
          )}
          {state(
            "dialog-static",
            "static (modal={false}): the same shell rendered in-flow, for demos and print",
            <DialogComponent label="Delete record?" onClose={() => {}} modal={false}>
              <p>Deleting is permanent.</p>
              <Button label="Cancel" type="button" variant="secondary" disabled={false} />
              <Button label="Delete" type="button" variant="primary" tone="danger" disabled={false} />
            </DialogComponent>,
          )}
          {state(
            "dialog-open",
            "open it: the content is renderer-composed (an input field, ErrorSummary, Cancel + Confirm); Escape and the background press route to onClose, focus returns to the opener, and the controls outside the dialog are inert while it is open",
            <DialogDemo />,
          )}
        </section>

        <OpenControlsStates />

        <RealScreensStates />

        <StressStates />
      </div>
    </>
  );
}
