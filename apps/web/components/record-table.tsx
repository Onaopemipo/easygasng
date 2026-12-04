"use client";
import React, {
  Children,
  cloneElement,
  isValidElement,
  useEffect,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react";
import { Modal } from "./ui";
export type RecordField = { label: string; value: string };
const interactive =
  'button,a,input,select,textarea,label,summary,details,[role="button"],[role="menuitem"],[contenteditable="true"]';
function readable(node: Node): string {
  if (node.nodeType === 3) return node.textContent ?? "";
  if (node.nodeType !== 1) return "";
  const el = node as HTMLElement;
  if (
    el.hidden ||
    el.getAttribute("aria-hidden") === "true" ||
    el.matches(
      'button,input,select,textarea,form,[popover],[role="menu"],svg,[data-detail-exclude]',
    )
  )
    return "";
  const style = getComputedStyle(el);
  if (style.display === "none" || style.visibility === "hidden") return "";
  if (el.tagName === "BR") return "\n";
  if (el.tagName === "IMG") return el.getAttribute("alt") ?? "";
  const value = Array.from(el.childNodes).map(readable).join("");
  return ["DIV", "P", "SMALL", "LI"].includes(el.tagName) ||
    ["block", "flex", "grid"].includes(style.display)
    ? "\n" + value + "\n"
    : value;
}
const tidy = (value: string) =>
  value
    .replace(/[\t ]+/g, " ")
    .replace(/ *\n */g, "\n")
    .trim();
export function tableRecordFields(row: HTMLTableRowElement): RecordField[] {
  const table = row.closest("table");
  const headers = Array.from(table?.tHead?.rows ?? []).at(-1)?.cells;
  const labels = Array.from(headers ?? []).flatMap((h) =>
    Array.from({ length: h.colSpan }, () => (h.textContent ?? "").trim()),
  );
  if (row.cells.length === 2 && row.cells[0].tagName === "TH")
    return [
      {
        label: tidy(row.cells[0].textContent ?? "Details"),
        value: tidy(readable(row.cells[1])) || "—",
      },
    ];
  let column = 0;
  return Array.from(row.cells).flatMap((cell) => {
    const label =
      cell.getAttribute("data-label") ||
      labels
        .slice(column, column + cell.colSpan)
        .filter(Boolean)
        .join(" / ") ||
      `Field ${column + 1}`;
    column += cell.colSpan;
    if (
      /^(actions|select(?: page| all)?|selection)$/i.test(label) ||
      cell.hasAttribute("data-detail-exclude")
    )
      return [];
    const value = tidy(readable(cell));
    return value ? [{ label, value }] : [];
  });
}
export function recordRowActivation(
  event: React.MouseEvent | React.KeyboardEvent,
  open: (row: HTMLTableRowElement) => void,
) {
  const row = event.currentTarget as HTMLTableRowElement;
  // Portaled dialogs belong to the React row tree, but their backdrop is outside the DOM row.
  if (event.defaultPrevented || !row.contains(event.target as Node)) return;
  const control = (event.target as Element).closest(interactive);
  if (control && row.contains(control)) return;
  if ("key" in event) {
    if (
      event.target !== event.currentTarget ||
      !["Enter", " "].includes(event.key)
    )
      return;
    event.preventDefault();
  } else if (
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey ||
    window.getSelection()?.toString()
  )
    return;
  row.focus({ preventScroll: true });
  open(row);
}
/** Native table semantics with one keyboard entry per record and a safe read-only fallback. */
export function RecordTable({
  children,
  detailTitle = "Record details",
  onRowOpen,
  ...props
}: ComponentProps<"table"> & {
  detailTitle?: string;
  onRowOpen?: (index: number) => void;
}) {
  const ref = useRef<HTMLTableElement>(null);
  const [selected, setSelected] = useState<{
    row: HTMLTableRowElement;
    signature: string;
    fields: RecordField[];
  } | null>(null);
  const signature = (fields: RecordField[]) =>
    fields[0]?.label + ":" + fields[0]?.value;
  useEffect(() => {
    if (!selected) return;
    const fields = tableRecordFields(selected.row);
    if (
      !ref.current?.contains(selected.row) ||
      signature(fields) !== selected.signature
    )
      setSelected(null);
    else if (JSON.stringify(fields) !== JSON.stringify(selected.fields))
      setSelected({ ...selected, fields });
  }, [children, selected]);
  let index = 0;
  function enhance(nodes: ReactNode, body = false): ReactNode {
    return Children.map(nodes, (node) => {
      if (!isValidElement(node)) return node;
      const element = node as React.ReactElement<any>;
      const inBody = body || node.type === "tbody";
      if (node.type === "tr" && inBody) {
        const rowIndex = index++;
        const cells = Children.toArray(element.props.children).filter(
          isValidElement,
        ) as React.ReactElement<any>[];
        if (cells.length === 1 && cells[0].props.colSpan > 1) return node;
        const open = (row: HTMLTableRowElement) => {
          if (onRowOpen) return onRowOpen(rowIndex);
          const trigger = row.querySelector<HTMLButtonElement>(
            '[data-record-open="true"]',
          );
          if (trigger && !trigger.disabled) {
            trigger.focus({ preventScroll: true });
            trigger.click();
            return;
          }
          const fields = tableRecordFields(row);
          if (fields.length)
            setSelected({ row, fields, signature: signature(fields) });
        };
        return cloneElement(element, {
          tabIndex: 0,
          "aria-haspopup": "dialog",
          "aria-description": `Open ${detailTitle.toLowerCase()}`,
          "data-record-row": "true",
          onClick: (event: React.MouseEvent) => {
            element.props.onClick?.(event);
            recordRowActivation(event, open);
          },
          onKeyDown: (event: React.KeyboardEvent) => {
            element.props.onKeyDown?.(event);
            recordRowActivation(event, open);
          },
        });
      }
      return cloneElement(element, {}, enhance(element.props.children, inBody));
    });
  }
  return (
    <>
      <table {...props} ref={ref} data-record-table="true">
        {enhance(children)}
      </table>
      {selected && (
        <Modal
          title={detailTitle}
          className="record-detail-dialog"
          onClose={() => setSelected(null)}
        >
          <dl className="record-detail-fields">
            {selected.fields.map((field, i) => (
              <div key={field.label + ":" + i}>
                <dt>{field.label}</dt>
                <dd>{field.value}</dd>
              </div>
            ))}
          </dl>
        </Modal>
      )}
    </>
  );
}
