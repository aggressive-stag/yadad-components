/**
 * Card 57: looks that only showed on real screens — a boolean under a thumb,
 * a short table title on a phone, and the buttons a renderer puts into a
 * dialog. Live state where a tap must be seen to change something.
 * `gallery/check/real-screens.ts` reads these states.
 */
import { useState } from "react";
import type { ReactNode } from "react";
import { BooleanInput } from "../../sets/base/boolean/v1/index.js";
import { Button } from "../../sets/base/button/v1/index.js";
import { Dialog } from "../../sets/base/dialog/v1/index.js";
import { ErrorSummary } from "../../sets/base/error-summary/v1/index.js";
import { FieldFrame } from "../../sets/base/field-frame/v1/index.js";
import { Table } from "../../sets/base/table/v1/index.js";

const LONG_TITLE = "Everything still to buy before the long weekend away";
const LONG_WORD = "Supercalifragilisticexpialidocious";

function Flag({ id, label, invalid = false }: { id: string; label: string; invalid?: boolean }): ReactNode {
  const [value, setValue] = useState(false);
  return (
    <FieldFrame inputId={id} errorId={`${id}-errors`} label={label} required={false} errors={invalid ? [{ path: "/flag", code: "invalid-value", message: "This value is not allowed.", hint: "" }] : []}>
      <BooleanInput inputId={id} field={{ id, type: "boolean", label }} value={value} onChange={(v) => setValue(v === true)} invalid={invalid} />
    </FieldFrame>
  );
}

function FlagCells(): ReactNode {
  const [done, setDone] = useState<ReadonlySet<number>>(new Set());
  const row = (n: number) => ({
    id: `r${n}`,
    cells: [
      <BooleanInput
        inputId={`g-real-cell-${n}`}
        field={{ id: "done", type: "boolean", label: "Done" }}
        value={done.has(n)}
        onChange={(v) => setDone((old) => new Set(v === true ? [...old, n] : [...old].filter((x) => x !== n)))}
        invalid={false}
        labelledBy="g-real-col-done"
      />,
      `Row ${n}`,
    ],
  });
  return (
    <Table
      caption="Flags"
      columns={[
        { id: "done", headerId: "g-real-col-done", label: "Done", sortable: false },
        { id: "name", headerId: "g-real-col-name", label: "Name", sortable: false },
      ]}
      rows={[row(1), row(2), row(3)]}
      onSort={() => undefined}
      empty="No rows."
    />
  );
}

function Titled({ id, caption }: { id: string; caption: string }): ReactNode {
  return (
    <Table
      caption={caption}
      columns={[
        { id: "item", headerId: `${id}-item`, label: "Item", sortable: false },
        { id: "count", headerId: `${id}-count`, label: "Count", sortable: false },
      ]}
      rows={[{ id: "r1", cells: ["Milk", "2"] }]}
      onSort={() => undefined}
      empty="Nothing."
    />
  );
}

const button = (label: string, variant: "primary" | "secondary" = "secondary"): ReactNode => <Button label={label} type="button" variant={variant} disabled={false} onPress={() => undefined} />;

const state = (id: string, title: string, children: ReactNode): ReactNode => (
  <div className="state" id={id}>
    <h3>{title}</h3>
    {children}
  </div>
);

export function RealScreensStates(): ReactNode {
  return (
    <section id="group-real-screens">
      <h2>Real screens</h2>
      {state("real-flags", "boolean fields: the box, its label and a thumb's room around the box all toggle it", <div><Flag id="g-real-flag" label="Pinned" /><Flag id="g-real-flag-error" label="Accept the terms" invalid /></div>)}
      {state("real-flag-cells", "boolean cells: each box has its own area, and no two overlap", <FlagCells />)}
      {state("real-title-short", "unsortable table, two-word title: one line where there is room", <Titled id="g-real-short" caption="Shopping list" />)}
      {state("real-title-long", "unsortable table, long title: it wraps, the page does not widen", <Titled id="g-real-long" caption={LONG_TITLE} />)}
      {state("real-title-word", "unsortable table, one long word in the title", <Titled id="g-real-word" caption={LONG_WORD} />)}
      {state(
        "real-dialog-buttons",
        "a dialog's buttons as a renderer composes them, one block after another",
        <Dialog label="Share the shopping list" onClose={() => undefined} modal={false}>
          <p>Everyone you add can change it.</p>
          <div data-yadad-dialog-conflict="">
            <ErrorSummary errors={[{ path: "/list", code: "conflict", message: "Someone else changed this list.", hint: "Load the latest version." }]} />
            {button("Load the latest version")}
          </div>
          {button("Cancel")}
          {button("Share it with everyone in the household", "primary")}
        </Dialog>,
      )}
    </section>
  );
}
