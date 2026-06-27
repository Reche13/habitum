"use client";

import { useState } from "react";
import { ZapIcon } from "lucide-react";
import { HabitCheck, ProgressRing } from "@/components/habits/habit-visuals";
import { MiniStrip, StreakCount, StreakIcon } from "@/components/habits/streak";
import { HabitMark } from "@/components/preview/habit-mark";
import { SAMPLE_TODAY, initialChecks, sampleDayStreak, sampleProgress, sampleRows } from "@/components/preview/sample";
import { deriveCheckIn, goalOf, stepOf } from "@/lib/habits/model";
import { withToday } from "@/lib/habits/streaks";
import { cn } from "@/lib/utils";

export function TodayPreview({ className }: { className?: string }) {
  const [checks, setChecks] = useState(initialChecks);
  const count = sampleRows.filter((h) => checks[h.id].completed).length;
  const dayStreak = withToday(sampleDayStreak, count > 0);
  const { todayXp, level } = sampleProgress(checks);

  return (
    <div className={cn("w-full max-w-[420px] rounded-[24px] bg-panel p-3 text-card-foreground shadow-float sm:p-4", className)}>
      <div className="mb-4 flex items-center gap-3 rounded-2xl bg-ink px-3.5 py-3 text-ink-foreground dark:ring-1 dark:ring-white/12">
        <StreakIcon streak={dayStreak} className="size-5" />
        <p className="min-w-0 flex-1 text-sm leading-tight">
          <span key={dayStreak.current} className="block font-semibold tabular-nums motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-1 motion-safe:duration-200">{dayStreak.current}-day streak</span>
          <span className="mt-0.5 block text-xs text-ink-foreground/65">
            {count > 0 ? "Today counts" : "Check in once to count today"}
          </span>
        </p>
        <span aria-hidden className="h-8 w-px bg-ink-foreground/15" />
        <div className="flex shrink-0 items-center gap-2">
          <ZapIcon aria-hidden className="size-5 fill-sun text-sun" />
          <p className="min-w-14 text-sm leading-tight tabular-nums">
            <span key={todayXp} className="block font-semibold motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-1 motion-safe:duration-200">+{todayXp} XP</span>
            <span className="mt-0.5 block text-xs text-ink-foreground/65">Level {level.level}</span>
            <span aria-hidden className="mt-1 block h-0.5 overflow-hidden rounded-full bg-ink-foreground/15">
              <span className="block h-full bg-sun transition-[width] duration-200 motion-reduce:transition-none" style={{ width: `${(level.into / level.size) * 100}%` }} />
            </span>
          </p>
        </div>
      </div>

      <div className="flex items-baseline justify-between gap-3 px-1">
        <p className="text-lg font-semibold tracking-tight">Today</p>
        <p aria-live="polite" className="text-sm text-muted-foreground tabular-nums">
          {count === sampleRows.length ? "All done for today" : `${count} of ${sampleRows.length} done`}
        </p>
      </div>
      <div aria-hidden className="mt-3 flex gap-1.5 px-1">
        {sampleRows.map((habit, index) => (
          <span
            key={habit.id}
            className={cn(
              "h-1.5 flex-1 rounded-full transition-colors duration-200 motion-reduce:transition-none",
              index < count ? "bg-foreground" : "bg-foreground/10",
            )}
          />
        ))}
      </div>

      <ul className="mt-4 flex flex-col gap-2">
        {sampleRows.map((habit) => {
          const state = checks[habit.id];
          const isCount = habit.type === "COUNT";
          const countLabel = `${state.value} of ${goalOf(habit)} ${habit.unit}`;
          return (
            <li key={habit.id}>
              <button
                type="button"
                aria-pressed={isCount ? undefined : state.completed}
                aria-label={isCount ? (state.completed ? `Undo ${habit.name}, ${countLabel}` : `Add ${stepOf(habit)} to ${habit.name}, ${countLabel}`) : undefined}
                onClick={() =>
                  setChecks((current) => {
                    const now = current[habit.id];
                    const value = now.completed ? 0 : now.value + stepOf(habit);
                    return { ...current, [habit.id]: deriveCheckIn(habit, { value, tiny: false }) };
                  })
                }
                className="group/check flex w-full cursor-pointer items-center gap-2.5 rounded-2xl bg-card p-2.5 pr-3 text-left ring-1 ring-foreground/8 transition-[box-shadow,transform] duration-200 outline-none hover:ring-foreground/15 focus-visible:ring-3 focus-visible:ring-ring/60 active:scale-[0.99] motion-reduce:transition-none motion-reduce:active:scale-100 sm:gap-3"
              >
                <HabitMark habit={habit} className={cn("transition-opacity duration-200 sm:size-10 sm:rounded-xl", state.completed && "opacity-70")} />
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className={cn("truncate text-sm leading-5 font-medium transition-colors sm:text-[15px]", state.completed && "text-muted-foreground")}>
                    {habit.name}
                  </span>
                  <span className="truncate text-xs leading-4 text-muted-foreground tabular-nums sm:text-[13px]">
                    {isCount ? (
                      <>
                        <span className={cn(state.value > 0 && !state.completed && "font-medium text-foreground")}>{countLabel}</span>
                        <span className="max-sm:hidden"> · {habit.cue}</span>
                      </>
                    ) : habit.cue}
                  </span>
                  <MiniStrip week={[...habit.recent, { date: SAMPLE_TODAY, status: state.completed ? "done" : "open" }]} tone={habit.tone} />
                </span>
                <StreakCount streak={withToday(habit.streak, state.completed)} className="min-w-9" />
                {isCount && !state.completed ? (
                  <ProgressRing habit={habit} value={state.value} />
                ) : (
                  <HabitCheck tone={habit.tone} state={state.completed ? "done" : "open"} className={state.completed ? "motion-safe:animate-in motion-safe:zoom-in-75 motion-safe:duration-200" : undefined} />
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
