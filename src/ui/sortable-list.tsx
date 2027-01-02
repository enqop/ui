"use client";

import { GripVertical } from "lucide-react";
import * as React from "react";
import { cn } from "../lib/cn";

export interface SortableItem {
  id: string;
  label: string;
  /** An icon or a picture at the start. */
  icon?: React.ReactNode;
  /** A few words at the end, before the handle. */
  note?: React.ReactNode;
}

export interface SortableListProps {
  /** What is put in order: "What to do first". Read by screen readers. */
  label: string;
  items: readonly SortableItem[];
  /** Called with the new order when a row is let go. */
  onItemsChange: (items: SortableItem[]) => void;
  className?: string;
}

interface Drag {
  id: string;
  from: number;
  to: number;
  /** How far the pointer has moved the row. */
  by: number;
  /** Let go, and on its way to its new place. */
  landing: boolean;
}

const move = <Value,>(list: readonly Value[], from: number, to: number) => {
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
};

/**
 * Rows that people put in their own order. A row is picked up like a card, and the others make
 * room for it. The handle also works with the arrow keys.
 *
 * **Use** for up to about ten things whose order means something: priorities, steps, favourites.
 *
 * **Avoid** it for long lists, and for an order that a rule can make: sort those.
 */
export function SortableList({ label, items, onItemsChange, className }: SortableListProps) {
  const list = React.useRef<HTMLUListElement>(null);
  const [drag, setDrag] = React.useState<Drag>();
  const [said, setSaid] = React.useState("");
  const focus = React.useRef<string>(undefined);

  // A row that was moved with the keys keeps the focus, although its element moved too.
  React.useLayoutEffect(() => {
    if (!focus.current) return;
    list.current?.querySelector<HTMLElement>(`[data-row="${CSS.escape(focus.current)}"] > button`)?.focus();
    focus.current = undefined;
  });

  const tops = React.useRef<{ top: number; height: number }[]>([]);
  const start = React.useRef(0);

  const pick = (event: React.PointerEvent<HTMLLIElement>, id: string, index: number) => {
    if (event.button !== 0 || drag) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    tops.current = [...(list.current?.children ?? [])].map((row) => {
      const { offsetTop, offsetHeight } = row as HTMLElement;
      return { top: offsetTop, height: offsetHeight };
    });
    start.current = event.clientY;
    setDrag({ id, from: index, to: index, by: 0, landing: false });
  };

  const pull = (event: React.PointerEvent) => {
    if (!drag || drag.landing) return;
    const by = event.clientY - start.current;
    const mine = tops.current[drag.from];
    if (!mine) return;
    const middle = mine.top + mine.height / 2 + by;
    let to = 0;
    tops.current.forEach(({ top, height }, index) => {
      if (index !== drag.from && middle > top + height / 2) to++;
    });
    setDrag({ ...drag, by, to });
  };

  const land = () => {
    if (!drag || drag.landing) return;
    const [mine, goal] = [tops.current[drag.from], tops.current[drag.to]];
    if (!mine || !goal) return;
    const by = drag.to > drag.from ? goal.top + goal.height - mine.height - mine.top : goal.top - mine.top;
    setDrag({ ...drag, by, landing: true });
    const wait = Number.parseFloat(
      getComputedStyle(document.documentElement).getPropertyValue("--duration-base"),
    );
    setTimeout(() => {
      setDrag(undefined);
      if (drag.to !== drag.from) onItemsChange(move(items, drag.from, drag.to));
    }, wait || 0);
  };

  const step = (index: number, by: -1 | 1) => {
    const to = index + by;
    const item = items[index];
    if (!item || to < 0 || to >= items.length) return;
    focus.current = item.id;
    onItemsChange(move(items, index, to));
    setSaid(`${item.label}, place ${to + 1} of ${items.length}`);
  };

  return (
    <div className={className}>
      <ul ref={list} aria-label={label} className="relative flex flex-col gap-2">
        {items.map((item, index) => {
          const mine = drag?.id === item.id;
          let shift = 0;
          if (drag && !mine) {
            const size = (tops.current[drag.from]?.height ?? 0) + 8;
            if (index > drag.from && index <= drag.to) shift = -size;
            if (index < drag.from && index >= drag.to) shift = size;
          }
          return (
            <li
              key={item.id}
              data-row={item.id}
              onPointerDown={(event) => pick(event, item.id, index)}
              onPointerMove={mine ? pull : undefined}
              onPointerUp={mine ? land : undefined}
              onPointerCancel={mine ? land : undefined}
              className={cn(
                "group/row surface flex min-h-12 cursor-grab touch-none select-none items-center gap-3 rounded-[min(var(--surface-radius),1.125rem)] py-1.5 ps-3 pe-1.5",
                drag &&
                  "transition-[translate,rotate,scale,box-shadow] duration-(--duration-base) ease-(--ease-settle)",
                mine && "z-10 cursor-grabbing shadow-overlay",
                mine && !drag.landing && "-rotate-2 scale-103 transition-[rotate,scale,box-shadow]",
              )}
              style={{ translate: `0 ${mine ? drag.by : shift}px` }}
            >
              {item.icon && <span className="flex shrink-0 [&_svg]:size-4">{item.icon}</span>}
              <span className="type-label min-w-0 flex-1 truncate">{item.label}</span>
              {item.note && <span className="type-caption text-muted-foreground">{item.note}</span>}
              <button
                type="button"
                aria-label={`Move ${item.label}`}
                aria-description="Use the up and down arrow keys"
                className="flex size-9 shrink-0 cursor-[inherit] items-center justify-center rounded-control text-muted-foreground group-hover/row:text-foreground"
                onKeyDown={(event) => {
                  const by = event.key === "ArrowUp" ? -1 : event.key === "ArrowDown" ? 1 : 0;
                  if (!by) return;
                  event.preventDefault();
                  step(index, by);
                }}
              >
                <GripVertical className={cn("size-4.5", mine && "text-grip")} />
              </button>
            </li>
          );
        })}
      </ul>
      <p role="status" className="sr-only">
        {said}
      </p>
    </div>
  );
}
