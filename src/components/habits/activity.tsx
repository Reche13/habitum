import type { ReactNode } from "react";
import { Heatmap, type HeatCell, type HeatKind } from "@/components/habits/heatmap";
import { Stat } from "@/components/habits/streak";
import type { Habit, HeatmapDay } from "@/lib/habits/model";

export const activityStats = "grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-1 sm:gap-y-4";

const plain = { done: "Done", held: "Missed, streak held", missed: "Missed", off: "Nothing due", open: "Still open" };

export function habitCell({ date, status, checkIn }: HeatmapDay, habit: Habit): HeatCell {
  const amount = checkIn ? `${checkIn.value}${habit.unit ? ` ${habit.unit}` : ""}` : "";
  if (checkIn?.completed && checkIn.tiny) return { date, kind: "mid", label: "Tiny version" };
  if (status === "done") return { date, kind: "full", label: habit.type === "COUNT" ? `Done, ${amount}` : "Done" };
  if (checkIn && checkIn.value > 0) {
    return { date, kind: "light", label: status === "held" ? `Partly done, ${amount}, streak held` : `Partly done, ${amount}` };
  }
  const label = status === "off" && habit.schedule === "WEEKLY_COUNT" ? "No check-in" : plain[status];
  return { date, kind: status, label };
}

function legendFor(cells: HeatCell[], names: [HeatKind, string][]) {
  return names.filter(([kind]) => cells.some((c) => c.kind === kind)).map(([kind, label]) => ({ kind, label }));
}

function Card({ subtitle, children }: { subtitle: string; children: ReactNode }) {
  return (
    <section aria-labelledby="activity-heading" className="rounded-[20px] border bg-card p-5">
      <h2 id="activity-heading" className="font-semibold">Last 90 days</h2>
      <p className="mb-4 text-[13px] text-muted-foreground">{subtitle}</p>
      {children}
    </section>
  );
}

export function HabitActivity({ habit, days, children }: { habit: Habit; days: HeatmapDay[]; children?: ReactNode }) {
  const cells = days.map((d) => habitCell(d, habit));
  const done = days.filter((d) => d.status === "done").length;
  return (
    <Card subtitle="Pick a day to see what happened.">
      <Heatmap
        cells={cells}
        tone={habit.tone}
        label={`${habit.name}, last 90 days`}
        summary={`${done} ${done === 1 ? "check-in" : "check-ins"} in the last 90 days`}
        legend={legendFor(cells, [
          ["full", "Done"],
          ["mid", "Tiny version"],
          ["light", "Partly done"],
          ["held", "Held"],
          ["missed", "Missed"],
          ["off", habit.schedule === "WEEKLY_COUNT" ? "No check-in" : "Nothing due"],
        ])}
        aside={children}
      />
    </Card>
  );
}

export function OverallActivity({ days }: { days: { date: string; done: number; due: number }[] }) {
  const cells: HeatCell[] = days.map(({ date, done, due }, i) => {
    if (due === 0) return { date, kind: "off", label: "Nothing due" };
    const label = `${done} of ${due} done`;
    if (done === due) return { date, kind: "full", label };
    if (done > 0) return { date, kind: done / due >= 0.5 ? "mid" : "light", label };
    return { date, kind: i === days.length - 1 ? "open" : "missed", label };
  });
  const active = days.filter((d) => d.done > 0).length;
  const perfect = days.filter((d) => d.due > 0 && d.done === d.due).length;
  const total = days.reduce((sum, d) => sum + d.done, 0);
  return (
    <Card subtitle="How much of each day's list you finished.">
      <Heatmap
        cells={cells}
        tone="leaf"
        label="All habits, last 90 days"
        summary="Pick a day to see what you finished."
        aside={
          <dl className={activityStats}>
            <Stat label="Active days" value={String(active)} />
            <Stat label="Perfect days" value={String(perfect)} />
            <Stat label="Check-ins" value={String(total)} />
          </dl>
        }
        legend={legendFor(cells, [
          ["full", "Everything"],
          ["mid", "Half or more"],
          ["light", "Some"],
          ["missed", "None"],
          ["off", "Nothing due"],
        ])}
      />
    </Card>
  );
}
