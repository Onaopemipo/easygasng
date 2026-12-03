"use client";
import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import { MoreHorizontal } from "lucide-react";

type Item = { label: string; onSelect: () => void; disabled?: boolean };
/** Native top-layer popovers keep row actions outside table clipping. */
export function InventoryActionMenu({
  label,
  items = [],
  children,
}: {
  label: string;
  items?: Item[];
  children?: ReactNode;
}) {
  const id = useId(),
    anchor = useRef<HTMLButtonElement>(null),
    panel = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const dismiss = (event: Event) => {
      if (event.target instanceof Node && panel.current?.contains(event.target))
        return;
      panel.current?.hidePopover();
    };
    window.addEventListener("resize", dismiss);
    window.addEventListener("scroll", dismiss, true);
    return () => {
      window.removeEventListener("resize", dismiss);
      window.removeEventListener("scroll", dismiss, true);
    };
  }, [open]);
  return (
    <>
      <button
        ref={anchor}
        type="button"
        className="inv-overflow"
        aria-label={label}
        aria-controls={id}
        aria-haspopup="menu"
        aria-expanded={open}
        popoverTarget={id}
      >
        <MoreHorizontal size={19} aria-hidden="true" />
      </button>
      <div
        id={id}
        ref={panel}
        popover="auto"
        role="menu"
        aria-label={label}
        className="inv-action-menu"
        onClickCapture={(event) => {
          if (
            event.target instanceof Element &&
            event.target.closest("button")
          ) {
            panel.current?.hidePopover();
            anchor.current?.focus();
          }
        }}
        onToggle={(event) => {
          const menu = event.currentTarget,
            visible = menu.matches(":popover-open");
          setOpen(visible);
          if (!visible || !anchor.current) return;
          const r = anchor.current.getBoundingClientRect(),
            width = document.documentElement.clientWidth,
            height = document.documentElement.clientHeight;
          menu.style.left = `${Math.max(8, Math.min(r.right - menu.offsetWidth, width - menu.offsetWidth - 8))}px`;
          menu.style.top = `${Math.max(8, r.bottom + menu.offsetHeight + 6 <= height - 8 ? r.bottom + 6 : r.top - menu.offsetHeight - 6)}px`;
          menu
            .querySelector<HTMLButtonElement>("button:not(:disabled)")
            ?.focus({ preventScroll: true });
        }}
        onBlur={(event) => {
          if (
            event.relatedTarget instanceof Node &&
            !event.currentTarget.contains(event.relatedTarget)
          )
            event.currentTarget.hidePopover();
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.preventDefault();
            event.currentTarget.hidePopover();
            anchor.current?.focus();
            return;
          }
          if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key))
            return;
          event.preventDefault();
          const buttons = Array.from(
            event.currentTarget.querySelectorAll<HTMLButtonElement>(
              "button:not(:disabled)",
            ),
          );
          if (!buttons.length) return;
          const current = buttons.indexOf(
              document.activeElement as HTMLButtonElement,
            ),
            i =
              event.key === "Home"
                ? 0
                : event.key === "End"
                  ? buttons.length - 1
                  : (current +
                      (event.key === "ArrowDown" ? 1 : -1) +
                      buttons.length) %
                    buttons.length;
          buttons[i]?.focus();
        }}
      >
        {children}
        {items.map((item) => (
          <button
            key={item.label}
            type="button"
            role="menuitem"
            disabled={item.disabled}
            onClick={() => {
              panel.current?.hidePopover();
              anchor.current?.focus();
              item.onSelect();
            }}
          >
            {item.label}
          </button>
        ))}
      </div>
    </>
  );
}
