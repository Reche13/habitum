"use client";

import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { heatCellClass as cellClass, type HeatKind } from "@/components/habits/habit-visuals";
import { toDbDate, type Tone } from "@/lib/habits/model";
import { cn } from "@/lib/utils";

export type { HeatKind };
export type HeatCell = { date: string; kind: HeatKind; label: string };

const format = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-US", { timeZone: "UTC", ...options }).format(toDbDate(date));

const describe = (cell: HeatCell) => `${format(cell.date, { weekday: "short", month: "short", day: "numeric" })}: ${cell.label}`;

const steps: Record<string, number> = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -7, ArrowRight: 7 };

export function Heatmap({
  cells,
  tone,
  label,
  summary,
  legend,
  aside,
}: {
  aside?: ReactNode;
  cells: HeatCell[];
  tone: Tone;
  label: string;
  summary: string;
  legend: { kind: HeatKind; label: string }[];
}) {
  const [selected, setSelected] = useState<number | null>(null);
  const [cursor, setCursor] = useState(cells.length - 1);
  const grid = useRef<HTMLDivElement>(null);

  const offset = (toDbDate(cells[0].date).getUTCDay() + 6) % 7;
  const columns = Math.ceil((offset + cells.length) / 7);

  const months: { column: number; name: string }[] = [];
  cells.forEach((cell, i) => {
    if (i !== 0 && !cell.date.endsWith("-01")) return;
    const column = Math.floor((offset + i) / 7);
    const last = months.at(-1);
    if (last && column - last.column < 3) months.pop();
    if (column < columns - 1) months.push({ column, name: format(cell.date, { month: "short" }) });
  });

  function onKeyDown(event: KeyboardEvent) {
    const step = steps[event.key];
    if (step === undefined) return;
    event.preventDefault();
    const next = Math.min(cells.length - 1, Math.max(0, cursor + step));
    setCursor(next);
    setSelected(next);
    grid.current?.querySelectorAll("button")[next]?.focus();
  }

  const template = { gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` };

  return (
    <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_9.5rem] sm:gap-6">
      <div className="min-w-0">
        <div className="grid grid-cols-[auto_1fr] gap-x-2 gap-y-1.5 text-xs text-muted-foreground">
          <span />
          <div aria-hidden className="grid h-4 gap-1" style={template}>
            {months.map((m) => (
              <span key={m.column} className="row-start-1 whitespace-nowrap" style={{ gridColumn: m.column + 1 }}>{m.name}</span>
            ))}
          </div>
          <div aria-hidden className="grid grid-rows-7 gap-1">
            {["Mon", "", "Wed", "", "Fri", "", ""].map((d, i) => (
              <span key={i} className="flex h-0 items-center self-center">{d}</span>
            ))}
          </div>
          <div
            ref={grid}
            role="group"
            aria-label={`${label}. Use the arrow keys to move between days.`}
            onKeyDown={onKeyDown}
            onMouseLeave={() => setSelected(null)}
            className="grid grid-flow-col grid-rows-7 gap-1"
            style={template}
          >
            {Array.from({ length: offset }, (_, i) => <span key={`pad-${i}`} />)}
            {cells.map((cell, i) => (
              <button
                key={cell.date}
                type="button"
                tabIndex={i === cursor ? 0 : -1}
                aria-label={describe(cell)}
                onMouseEnter={() => setSelected(i)}
                onFocus={() => {
                  setCursor(i);
                  setSelected(i);
                }}
                onBlur={() => setSelected(null)}
                onClick={() => setSelected(i)}
                className={cn(
                  "aspect-square w-full rounded-[4px] outline-none focus-visible:ring-2 focus-visible:ring-foreground focus-visible:ring-offset-1 focus-visible:ring-offset-card",
                  cellClass(cell.kind, tone),
                  selected === i && "ring-2 ring-foreground/70 ring-offset-1 ring-offset-card",
                )}
              />
            ))}
          </div>
        </div>
        <p className="mt-3 min-h-5 text-sm sm:min-h-10 text-muted-foreground tabular-nums">
          {selected === null ? summary : <span className="text-foreground">{describe(cells[selected])}</span>}
        </p>
        <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
          {legend.map((item) => (
            <li key={item.kind} className="flex items-center gap-1.5">
              <span aria-hidden className={cn("size-3 rounded-[3px]", cellClass(item.kind, tone))} />
              {item.label}
            </li>
          ))}
        </ul>
      </div>
      {aside ? <div className="border-t border-foreground/8 pt-5 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-6">{aside}</div> : null}
    </div>
  );
}
