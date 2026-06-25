"use client";

import { useRef, useState } from "react";
import { PencilIcon, SproutIcon } from "lucide-react";
import { toast } from "sonner";
import { HabitBadge, HabitCheck, ProgressRing, habitIcons } from "@/components/habits/habit-visuals";
import { MiniStrip, StreakCount, miniStripDescription, streakDescription } from "@/components/habits/streak";
import { CountDialog } from "@/components/today/count-dialog";
import { goalOf, stepOf, type CheckInInput, type CheckInState, type TodayHabit } from "@/lib/habits/model";
import { withToday, type Day } from "@/lib/habits/streaks";
import { cn } from "@/lib/utils";

const focus = "outline-none focus-visible:ring-3 focus-visible:ring-ring/60";

export function HabitRow({
  habit,
  date,
  state,
  onChange,
}: {
  habit: TodayHabit;
  date: string;
  state: CheckInState;
  onChange: (input: CheckInInput) => void;
}) {
  const [editing, setEditing] = useState(false);
  const editRef = useRef<HTMLButtonElement>(null);
  const isCount = habit.type === "COUNT";
  const goal = goalOf(habit);
  const step = Math.min(stepOf(habit), Math.max(1, goal - state.value));
  const check = state.tiny ? "tiny" : state.completed ? "done" : "open";

  const streak = withToday(habit.streak, state.completed);
  const week: Day[] = [...habit.recent, { date, status: state.completed ? "done" : "open" }];
  const details: string[] = [];
  if (state.tiny) details.push(habit.tinyVersion ? `Tiny version: ${habit.tinyVersion}` : "Tiny version");
  else if (habit.cue) details.push(habit.cue);
  if (habit.schedule === "WEEKLY_COUNT" && habit.weeklyTarget) {
    details.push(`${habit.doneEarlierThisWeek + (state.completed ? 1 : 0)} of ${habit.weeklyTarget} this week`);
  }
  const countLabel = `${state.value} of ${goal}${habit.unit ? ` ${habit.unit}` : ""}`;

  const body = (
    <>
      <HabitBadge
        icon={habitIcons[habit.icon].icon}
        tone={habit.tone}
        className={cn("size-10 rounded-xl transition-opacity duration-200", state.completed && "opacity-70")}
      />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className={cn("text-[15px] leading-5 font-medium break-words transition-colors duration-200", state.completed && "text-muted-foreground")}>
          {habit.name}
        </span>
        {isCount && !state.tiny ? (
          <span className="text-[13px] leading-[18px] break-words text-muted-foreground tabular-nums">
            <span className={cn(state.value > 0 && !state.completed && "font-medium text-foreground")}>{countLabel}</span>
            <PencilIcon aria-hidden className="ml-1.5 inline size-3 -translate-y-px opacity-70" />
            {details.length > 0 ? ` · ${details.join(" · ")}` : null}
          </span>
        ) : details.length > 0 ? (
          <span className="text-[13px] leading-[18px] break-words text-muted-foreground">{details.join(" · ")}</span>
        ) : null}
        <MiniStrip week={week} tone={habit.tone} />
      </span>
      <StreakCount streak={streak} className={cn("min-w-10", isCount && "mr-2")} />
    </>
  );

  function countAction() {
    if (state.tiny) {
      onChange({ value: state.value, tiny: false });
    } else if (state.completed) {
      const previous = state.value;
      onChange({ value: 0, tiny: false });
      toast(`${habit.name} reset`, {
        id: `reset-${habit.id}`,
        action: { label: "Undo", onClick: () => onChange({ value: previous, tiny: false }) },
      });
    } else {
      onChange({ value: state.value + step, tiny: false });
    }
  }

  return (
    <li className="rounded-2xl bg-card ring-1 ring-foreground/8 transition-shadow hover:ring-foreground/15">
      {isCount ? (
        <div className="flex items-center gap-1 p-1.5">
          <button
            ref={editRef}
            type="button"
            aria-haspopup="dialog"
            aria-label={`Edit progress for ${habit.name}, ${state.tiny ? details[0] : countLabel}${streak.current > 0 ? `, ${streakDescription(streak)}` : ""}, ${miniStripDescription(week)}`}
            onClick={() => setEditing(true)}
            className={cn("flex min-h-14 min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-xl p-1.5 text-left", focus)}
          >
            {body}
          </button>
          <button
            type="button"
            onClick={countAction}
            aria-label={state.completed ? `Undo ${habit.name}` : `Add ${step} to ${habit.name}`}
            className={cn("group/check flex h-11 min-w-11 shrink-0 cursor-pointer items-center justify-end gap-1.5 rounded-full pr-2 active:scale-95 motion-reduce:active:scale-100", !state.completed && step > 1 && "pl-2", focus)}
          >
            {!state.completed && step > 1 ? (
              <span aria-hidden className="text-xs font-medium text-muted-foreground tabular-nums">+{step}</span>
            ) : null}
            {state.completed ? <HabitCheck tone={habit.tone} state={check} className="motion-safe:animate-in motion-safe:zoom-in-75 motion-safe:duration-200" /> : <ProgressRing habit={habit} value={state.value} />}
          </button>
          <CountDialog
            habit={habit}
            value={state.value}
            open={editing}
            returnFocus={editRef}
            onOpenChange={setEditing}
            onSave={(value) => onChange({ value, tiny: value === state.value && state.tiny })}
          />
        </div>
      ) : (
        <button
          type="button"
          aria-pressed={state.completed}
          onClick={() => onChange({ value: state.completed ? 0 : 1, tiny: false })}
          className={cn("group/check flex min-h-[68px] w-full cursor-pointer items-center gap-3 rounded-2xl p-3 pr-1.5 text-left", focus)}
        >
          {body}
          <span className="flex w-11 justify-center">
            <HabitCheck tone={habit.tone} state={check} />
          </span>
        </button>
      )}

      {habit.tinyVersion && !state.completed ? (
        <div className="-mt-1 pr-3 pb-3 pl-16">
          <button
            type="button"
            onClick={(event) => {
              // This button disappears, so hand focus to the row's main control.
              const row = event.currentTarget.closest("li");
              const controls = row?.querySelectorAll<HTMLButtonElement>("button");
              controls?.[isCount ? 1 : 0]?.focus({ preventScroll: true });
              onChange({ value: state.value, tiny: true });
            }}
            className={cn(
              "relative inline-flex min-h-8 max-w-full cursor-pointer items-center gap-1.5 rounded-full bg-foreground/6 px-3 py-1 text-left text-xs font-medium transition-colors after:absolute after:-inset-y-1.5 after:inset-x-0 hover:bg-foreground/10",
              focus,
            )}
          >
            <SproutIcon aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
            <span className="break-words">
              <span className="text-muted-foreground">Tiny version:</span> {habit.tinyVersion}
            </span>
          </button>
        </div>
      ) : null}
    </li>
  );
}
