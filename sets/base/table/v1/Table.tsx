"use client";

import type { RecordActionItem, TableProps, TableRow } from "@yadad/core";
import { useEffect, useId, useState } from "react";
import { Menu } from "../../../internal/menu/v1/index.js";
import { Skeleton } from "../../../internal/skeleton/v1/index.js";
import type { ReactNode } from "react";

const ariaSort = (sort: "asc" | "desc" | undefined) => (sort === "asc" ? "ascending" : sort === "desc" ? "descending" : undefined);
const arrow = (sort: "asc" | "desc" | undefined) => (sort === "asc" ? "▲" : sort === "desc" ? "▼" : "");

/** A phone-width viewport: the same thumb-first layout the @container rules in table.css pick up. */
const PHONE_QUERY = "(max-width: 500px)";

/**
 * Every word the table says, as a prop; each default is the English literal
 * that was hardcoded before (card 15a). `sortedLabel` receives "ascending" or
 * "descending" — the `aria-sort` attribute itself is a spec value and stays
 * untranslated; `menuAriaLabel` receives the row caption so the trigger
 * keeps naming its row.
 */
export interface TableStrings {
  /** Live-region text while an action is in flight. Default: "Working...". */
  readonly workingLabel?: string;
  /** Phone menu trigger text. Default: "Actions…". */
  readonly menuLabel?: string;
  /** Phone menu trigger accessible name. Called with the table caption. Default: the trigger's text and the row's first cell. */
  readonly menuAriaLabel?: (rowLabel: string) => string;
  /** Open phone menu panel accessible name. Called with the table caption. Default: the trigger's text and the row's first cell. */
  readonly menuPanelAriaLabel?: (rowLabel: string) => string;
  /** Phone menu cancel button. Default: "Cancel". */
  readonly cancelLabel?: string;
  /** Screen-reader sort status. Default: `, sorted ${direction}`. */
  readonly sortedLabel?: (direction: "ascending" | "descending") => string;
}

function isPhone(): boolean {
  return typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia(PHONE_QUERY).matches;
}

function ActionButton({ action, disabled }: { action: RecordActionItem; disabled: boolean }): ReactNode {
  // The button's accessible name is its label verbatim (the card's wording);
  // inside a table cell the row and column header already give context.
  // `disabled` is the whole row's pending state (the contract: a record with
  // an action in flight disables its buttons), not the item's own flag.
  return (
    <button type="button" data-part="action" data-tone={action.tone} disabled={disabled} onClick={action.onPress}>
      {action.label}
    </button>
  );
}

/**
 * The actions cell for one row (RFC 0007). Desktop: every action is a button
 * in the cell. Phone width: two or more actions collapse into an "Actions…"
 * menu with the board's "Move to…" behaviour — Tab reaches the trigger,
 * Enter or Space opens the panel, every action is reachable by Tab, Escape
 * closes and focus returns to the trigger — all of that focus movement is
 * `Menu`'s own contract (sets/internal/menu), including the refocus through
 * a ref when the trigger unmounts while open. One action stays a plain
 * button on phones too. While a record has an action in flight every one of
 * its buttons is disabled and a polite status says
 * "Working...". There is no disabled-with-a-reason state: the renderer hides
 * unavailable actions instead.
 */
function RowActions({ actions, caption, nameCellId, strings }: { actions: readonly RecordActionItem[]; caption: string; nameCellId: string; strings: TableStrings }): ReactNode {
  const [phone, setPhone] = useState(isPhone);

  // Re-evaluate the phone breakpoint; jsdom has no matchMedia (desktop).
  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia(PHONE_QUERY);
    const onChange = (): void => setPhone(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // The live region is always mounted; only its text changes. A region
  // inserted at the moment work starts is often not announced (screen
  // readers watch regions that already exist).
  const pending = actions.some((a) => a.pending);
  const status = (
    <span data-part="action-status" role="status">
      {pending ? (strings.workingLabel ?? "Working...") : ""}
    </span>
  );

  const useMenu = phone && actions.length > 1;
  const triggerId = `${nameCellId}-actions`;
  // Named by the row's first cell, whatever it holds, so twenty rows are not twenty equal buttons.
  const nameOf = (own: ((caption: string) => string) | undefined) => (own ? { "aria-label": own(caption) } : { "aria-labelledby": `${triggerId} ${nameCellId}` });

  return (
    <Menu>
      {({ open, openMenu, close, triggerRef, panelRef, wrapperProps }) => (
        <span
          data-part="actions"
          {...wrapperProps}
        >
          {status}
          {useMenu ? (
            <button
              ref={triggerRef}
              id={triggerId}
              type="button"
              data-part="actions-trigger"
              data-yadad-focus-return="actions"
              aria-haspopup="true"
              aria-expanded={open}
              {...nameOf(strings.menuAriaLabel)}
              onClick={openMenu}
            >
              {strings.menuLabel ?? "Actions…"}
            </button>
          ) : (
            <span data-part="actions-list">
              {actions.map((a) => (
                <ActionButton key={a.id} action={a} disabled={pending} />
              ))}
            </span>
          )}
          {useMenu && open ? (
            <span
              ref={panelRef}
              tabIndex={-1}
              data-part="actions-panel"
              data-yadad-focus-return="actions"
              role="group"
              {...nameOf(strings.menuPanelAriaLabel)}
            >
              {actions.map((a) => (
                <ActionButton key={a.id} action={a} disabled={pending} />
              ))}
              <button type="button" data-part="actions-cancel" onClick={close}>
                {strings.cancelLabel ?? "Cancel"}
              </button>
            </span>
          ) : null}
        </span>
      )}
    </Menu>
  );
}

/**
 * `data-column-id` on the record-actions column. It cannot be a plain
 * `actions`: a field may itself be called that, and the two columns must stay
 * apart for a host's per-column selectors.
 */
const ACTIONS_COLUMN_ID = "_actions";

/**
 * A semantic table. Sortable headers hold a button; the sorted one carries
 * aria-sort and a visually hidden status so the button names its direction.
 * Under a narrow container (see table.css) rows stack as cards, each cell
 * labelled by its column via data-label; explicit roles keep the table
 * semantics when the CSS display type is no longer table. Rows with `actions`
 * gain a last column headed `actionsLabel` ("Actions") of action buttons
 * (RFC 0007; see RowActions for the phone menu). A grouped table (RFC 0013
 * item 5) draws one `tbody` per `groups` entry, each headed by a
 * `th scope="rowgroup"` with the group's heading and "(continued)" when the
 * group carried over from the page before; without `groups` the table is
 * flat, as before. Plain DOM for now; virtualization arrives with a later
 * version.
 */
export function Table({ caption, columns, rows, onSort, empty, actionsLabel, groups, strings = {}, loading = false, skeletonRows = 5 }: TableProps<ReactNode> & { strings?: TableStrings; loading?: boolean; skeletonRows?: number }): ReactNode {
  const base = useId();
  const hasActions = rows.some((row) => row.actions !== undefined && row.actions.length > 0);
  const columnCount = columns.length + (hasActions ? 1 : 0);
  // The engine sends `groups` in order, covering every row, when the table
  // groups (RFC 0013 item 5). A group runs to the next group's `firstRow`,
  // or to the last row. Loading and the empty state keep their flat shape.
  const grouped = !loading && rows.length > 0 && groups !== undefined && groups.length > 0;

  // `r` is the row's index in the whole table, not in its group: the actions
  // cell's id must stay unique across the page's tbodys.
  const renderRow = (row: TableRow<ReactNode>, r: number): ReactNode => (
    <tr key={row.id} role="row" data-yadad-row={row.id} data-part="row">
      {row.cells.map((cell, i) => (
        <td key={columns[i]?.id ?? i} {...(i === 0 && hasActions ? { id: `${base}-row${r}` } : {})} role="cell" data-label={columns[i]?.label} data-part="cell" data-column-id={columns[i]?.id}>
          {cell}
        </td>
      ))}
      {hasActions ? (
        <td role="cell" data-label={actionsLabel ?? "Actions"} data-part="cell" data-col="actions" data-column-id={ACTIONS_COLUMN_ID}>
          {row.actions && row.actions.length > 0 ? <RowActions actions={row.actions} caption={caption} nameCellId={`${base}-row${r}`} strings={strings} /> : null}
        </td>
      ) : null}
    </tr>
  );

  return (
    <div data-yadad="table" data-part="root" data-column-count={columnCount}>
      <table data-part="table" role="table">
        <caption data-part="caption">{caption}</caption>
        <thead role="rowgroup">
          <tr role="row">
            {columns.map((c) => (
              <th key={c.id} id={c.headerId} scope="col" role="columnheader" data-part="header" data-column-id={c.id} aria-sort={ariaSort(c.sort)}>
                {c.sortable ? (
                  <button type="button" data-part="sort" onClick={() => onSort(c.id)}>
                    {c.label}
                    {c.sort ? <span data-part="sort-status">{(strings.sortedLabel ?? ((direction: "ascending" | "descending") => `, sorted ${direction}`))(ariaSort(c.sort) ?? "ascending")}</span> : null}
                    <span data-part="sort-indicator" aria-hidden="true">
                      {arrow(c.sort)}
                    </span>
                  </button>
                ) : (
                  c.label
                )}
              </th>
            ))}
            {hasActions ? (
              <th scope="col" role="columnheader" data-part="header" data-col="actions" data-column-id={ACTIONS_COLUMN_ID}>
                {actionsLabel ?? "Actions"}
              </th>
            ) : null}
          </tr>
        </thead>
        {grouped && groups
          ? groups.map((group, gi) => {
              const next = gi + 1 < groups.length ? groups[gi + 1] : undefined;
              const end = next ? next.firstRow : rows.length;
              return (
                <tbody key={group.id} role="rowgroup" data-part="group" data-group-id={group.id}>
                  <tr role="row" data-part="group-row">
                    <th scope="rowgroup" colSpan={columnCount} data-part="group-header" data-group-id={group.id}>
                      {group.heading}
                      {group.continued ? <span data-part="continued"> (continued)</span> : null}
                    </th>
                  </tr>
                  {rows.slice(group.firstRow, end).map((row, i) => renderRow(row, group.firstRow + i))}
                </tbody>
              );
            })
          : (
            <tbody role="rowgroup">
              {loading ? (
                // Loading holds the shape (card 15e): skeleton rows inside the
                // real table, so column geometry is the real columns' and the
                // arriving content does not jump. `empty` keeps its meaning of
                // *loaded with zero rows* — it never doubles as loading.
                Array.from({ length: Math.max(0, skeletonRows) }, (_, r) => (
                  <tr key={`skeleton-${r}`} role="row" data-part="skeleton-row">
                    {Array.from({ length: columnCount }, (_, c) => (
                      <td key={columns[c]?.id ?? c} role="cell" data-label={columns[c]?.label} data-part="cell" data-column-id={columns[c]?.id ?? (c === columns.length && hasActions ? ACTIONS_COLUMN_ID : undefined)}>
                        <Skeleton width={c === 0 ? "70%" : `${50 + ((r * 13 + c * 29) % 40)}%`} height="1em" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : rows.length === 0 ? (
                <tr role="row">
                  <td colSpan={columnCount} role="cell" data-part="empty">
                    {empty}
                  </td>
                </tr>
              ) : (
                rows.map((row, r) => renderRow(row, r))
              )}
            </tbody>
          )}
      </table>
    </div>
  );
}
