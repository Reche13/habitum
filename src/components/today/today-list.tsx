"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRightIcon, CoffeeIcon, PlusIcon, SproutIcon, ZapIcon } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { NewHabitDialog } from "@/components/habits/habit-dialog";
import { HeldNote, StreakIcon } from "@/components/habits/streak";
import { HabitRow } from "@/components/today/habit-row";
import { useCheckIns } from "@/components/today/use-check-ins";
import { WorldLink } from "@/components/world/sections";
import { Button, buttonVariants } from "@/components/ui/button";
import { celebrate } from "@/components/today/celebrate";
import { MAX_ACTIVE_HABITS, deriveCheckIn, localDateIn, type CheckInInput, type CheckInState, type TodayData, type TodayHabit } from "@/lib/habits/model";
import { progressWithToday, xpFor } from "@/lib/habits/progression";
import { withToday } from "@/lib/habits/streaks";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

function useDayRollover(date: string, timezone: string) {
  const router = useRouter();
  useEffect(() => {
    const check = () => {
      if (document.visibilityState === "visible" && localDateIn(timezone, new Date()) !== date) router.refresh();
    };
    const timer = window.setInterval(check, 60_000);
    document.addEventListener("visibilitychange", check);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, [date, timezone, router]);
}

export function TodayList({ data }: { data: TodayData }) {
  const { habits, activeCount, archivedCount, date, timezone } = data;
  const { stateOf, update } = useCheckIns(habits, date);
  useDayRollover(date, timezone);

  if (activeCount === 0) {
    return (
      <EmptyState icon={SproutIcon} title={archivedCount > 0 ? "No active habits" : "No habits yet"}
        text={archivedCount > 0 ? "Add something new, or restore one of your archived habits." : "Add one small thing you'd like to do regularly. You can check it off right here."}
      >
        <div className="flex flex-wrap justify-center gap-2">
          <NewHabitDialog activeCount={0} trigger={<Button size="lg" />}>
            <PlusIcon data-icon="inline-start" />
            {archivedCount > 0 ? "New habit" : "Add your first habit"}
          </NewHabitDialog>
          {archivedCount > 0 ? (
            <Link href={routes.progress} className={buttonVariants({ variant: "outline", size: "lg" })}>See archived</Link>
          ) : null}
        </div>
      </EmptyState>
    );
  }

  const done = habits.filter((habit) => stateOf(habit).completed).length;
  const allDone = habits.length > 0 && done === habits.length;
  const dayStreak = withToday(data.dayStreak, done > 0 || data.doneOffList);
  const held = habits.filter((habit) => withToday(habit.streak, stateOf(habit).completed).held);

  const progressOf = (changed?: TodayHabit, next?: CheckInState) => {
    const states = habits.map((habit) => ({ habit, state: changed === habit && next ? next : stateOf(habit) }));
    return progressWithToday(data.progress, {
      xp: states.reduce((sum, { habit, state }) => sum + xpFor(habit, state), 0),
      entries: states.map(({ habit, state }) => ({ ...state, habitId: habit.id })),
      due: habits.length,
    });
  };
  const progress = progressOf();
  const { level, into, size } = progress.level;

  function checkIn(habit: TodayHabit, input: CheckInInput) {
    celebrate(progress, progressOf(habit, deriveCheckIn(habit, input)));
    update(habit, input);
  }

  const summary = (
    <div className="flex items-center gap-3 rounded-2xl bg-ink px-3.5 py-3 text-ink-foreground sm:gap-4 sm:px-4 dark:ring-1 dark:ring-white/12">
      <StreakIcon streak={dayStreak} className={cn("size-5 sm:size-6", dayStreak.current === 0 && "text-ink-foreground/60")} />
      <p className="min-w-0 flex-1 text-sm leading-tight">
        <span className="block font-semibold tabular-nums">
          {dayStreak.current > 0 ? `${dayStreak.current}-day streak` : "Start a streak"}
        </span>
        <span className="mt-0.5 block text-xs text-ink-foreground/65">
          {dayStreak.held
            ? "Held after a missed day"
            : done > 0 || data.doneOffList
              ? "Today counts"
              : habits.length === 0
                ? dayStreak.current > 0 ? "Safe on days off" : "Nothing due today"
                : "Check in once to count today"}
        </span>
      </p>
      <span aria-hidden className="h-8 w-px bg-ink-foreground/15" />
      <Link
        href={routes.progress}
        title={`${into} of ${size} XP to level ${level + 1}`}
        className="-m-1.5 flex shrink-0 items-center gap-2 rounded-lg p-1.5 transition-colors outline-none hover:bg-ink-foreground/8 focus-visible:ring-2 focus-visible:ring-ink-foreground/70"
      >
        <ZapIcon aria-hidden className="size-5 fill-sun text-sun" />
        <span className="min-w-14 text-sm leading-tight tabular-nums">
          <span key={progress.todayXp} className="block font-semibold motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-1 motion-safe:duration-200">
            +{progress.todayXp} XP<span className="sr-only"> today,</span>
          </span>
          <span className="mt-0.5 block text-xs text-ink-foreground/65">Level {level}</span>
          <span aria-hidden className="mt-1 block h-0.5 overflow-hidden rounded-full bg-ink-foreground/15">
            <span className="block h-full bg-sun transition-[width] duration-200 motion-reduce:transition-none" style={{ width: `${(into / size) * 100}%` }} />
          </span>
        </span>
      </Link>
    </div>
  );

  return (
    <div className="flex w-full max-w-xl flex-col gap-4">
      {habits.length === 0 ? (
        <>
          {summary}
          <EmptyState icon={CoffeeIcon} title="Nothing due today" text="Your habits are either off today or already done for the week. Enjoy the break." />
        </>
      ) : (
        <section aria-labelledby="today-heading" className="rounded-[24px] bg-panel p-3 ring-1 ring-foreground/6 sm:p-5">
          <div className="mb-4">{summary}</div>
          <div className="flex items-baseline justify-between gap-3 px-1 pt-1">
            <h2 id="today-heading" className="text-lg font-semibold tracking-tight">Today</h2>
            <p aria-live="polite" className="text-sm text-muted-foreground tabular-nums">
              {allDone ? "All done for today" : `${done} of ${habits.length} done`}
            </p>
          </div>
          <div aria-hidden className="mt-3 flex gap-1.5 px-1">
            {habits.map((habit, index) => (
              <span
                key={habit.id}
                className={cn(
                  "h-1.5 flex-1 rounded-full transition-colors duration-200 motion-reduce:transition-none",
                  index < done ? "bg-foreground" : "bg-foreground/10",
                )}
              />
            ))}
          </div>
          <ul className="mt-4 flex flex-col gap-2">
            {habits.map((habit) => (
              <HabitRow key={habit.id} habit={habit} date={date} state={stateOf(habit)} onChange={(input) => checkIn(habit, input)} />
            ))}
          </ul>
          {held.length > 0 ? (
            <HeldNote className="mt-3" title={held.length === 1 ? "Streak held. Don't miss twice." : `${held.length} streaks held. Don't miss twice.`}>
              {held.length === 1
                ? `${held[0].streak.unit === "week" ? "Hit this week's target for" : "Check in on"} ${held[0].name} to keep going.`
                : `Keep going with ${new Intl.ListFormat("en", { type: "conjunction" }).format(held.map((h) => h.name))}.`}
            </HeldNote>
          ) : dayStreak.held ? (
            <HeldNote className="mt-3">Check in on any habit to keep your day streak going.</HeldNote>
          ) : null}
        </section>
      )}
      <WorldLink progress={progress} />
      <div className="flex flex-wrap items-center justify-between gap-2">
        {activeCount < MAX_ACTIVE_HABITS ? (
          <NewHabitDialog activeCount={activeCount} trigger={<Button variant="outline" className="h-10" />}>
            <PlusIcon data-icon="inline-start" />
            New habit
          </NewHabitDialog>
        ) : (
          <p className="px-1 text-sm text-muted-foreground">You&apos;re at the limit of {MAX_ACTIVE_HABITS} habits.</p>
        )}
        <Link href={routes.progress} className={cn(buttonVariants({ variant: "ghost" }), "h-10")}>
          Manage habits
          <ArrowRightIcon data-icon="inline-end" />
        </Link>
      </div>
    </div>
  );
}
