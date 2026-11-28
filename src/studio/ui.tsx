import {
  Add01Icon,
  ArrowDown01Icon,
  ArrowRight02Icon,
  Copy01Icon,
  Delete02Icon,
  Download04Icon,
  Moon02Icon,
  Redo02Icon,
  Rotate01Icon,
  ShuffleIcon,
  Settings02Icon,
  SparklesIcon,
  Sun03Icon,
  Tick02Icon,
  Undo02Icon,
  Upload04Icon,
  ViewIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";

export type IconName = "copy" | "check" | "download" | "upload" | "spark" | "arrow" | "trash" | "eye" | "rotate" | "plus" | "gear" | "chevron" | "moon" | "sun" | "undo" | "redo" | "shuffle";

/** The studio's icons, from Hugeicons. */
const ICONS: Record<IconName, IconSvgElement> = {
  copy: Copy01Icon,
  check: Tick02Icon,
  download: Download04Icon,
  upload: Upload04Icon,
  spark: SparklesIcon,
  arrow: ArrowRight02Icon,
  trash: Delete02Icon,
  eye: ViewIcon,
  rotate: Rotate01Icon,
  plus: Add01Icon,
  gear: Settings02Icon,
  chevron: ArrowDown01Icon,
  moon: Moon02Icon,
  sun: Sun03Icon,
  undo: Undo02Icon,
  redo: Redo02Icon,
  shuffle: ShuffleIcon,
};

export function Icon({ name }: { name: IconName }) {
  return <HugeiconsIcon className="icon" icon={ICONS[name]} size={16} strokeWidth={1.8} color="currentColor" aria-hidden="true" focusable="false" />;
}

/**
 * Open state for a popover anchored in `root`: closes on a click or focus outside it and on Escape
 * (which returns focus to the trigger).
 */
export function usePopover() {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => {
      if (root.current && !root.current.contains(e.target as Node)) setOpen(false);
    };
    const key = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      trigger.current?.focus();
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("focusin", away);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("focusin", away);
      document.removeEventListener("keydown", key);
    };
  }, [open]);
  return { open, setOpen, root, trigger };
}

export interface MenuItem {
  label: string;
  hint?: string;
  onSelect: () => void;
}

/**
 * A button that opens a short menu of choices. Arrow keys move between them; choosing one closes
 * the menu. `done` swaps the button's icon and label for a moment (e.g. "Copied").
 */
export function MenuButton({ icon, label, items, done, placement = "top", primary, onOpen }: { icon: IconName; label: string; items: MenuItem[]; done?: string; placement?: "top" | "bottom"; primary?: boolean; onOpen?: () => void }) {
  const { open, setOpen, root, trigger } = usePopover();
  const list = useRef<HTMLDivElement>(null);
  const id = useId();
  useEffect(() => {
    if (open) list.current?.querySelector<HTMLButtonElement>("button")?.focus();
  }, [open]);
  const onKey = (event: KeyboardEvent) => {
    const step = event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const buttons = [...(list.current?.querySelectorAll<HTMLButtonElement>("button") ?? [])];
    const at = buttons.indexOf(document.activeElement as HTMLButtonElement);
    buttons[(at + step + buttons.length) % buttons.length]?.focus();
  };
  return (
    <div className="menu" ref={root}>
      <button
        ref={trigger}
        type="button"
        className={primary ? "btn btn-sm btn-primary" : "btn btn-sm"}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={() => { if (!open) onOpen?.(); setOpen(!open); }}
      >
        <Icon name={done ? "check" : icon} />
        {done ?? label}
        <Icon name="chevron" />
      </button>
      {open ? (
        <div ref={list} id={id} className={`popover popover-${placement}`} role="menu" aria-label={label} onKeyDown={onKey}>
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              role="menuitem"
              className="menu-item"
              onClick={() => {
                setOpen(false);
                trigger.current?.focus();
                item.onSelect();
              }}
            >
              <span>{item.label}</span>
              {item.hint ? <small>{item.hint}</small> : null}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export interface Choice<T extends string> {
  value: T;
  label: string;
  /** One line on what it shows. */
  hint: string;
}
