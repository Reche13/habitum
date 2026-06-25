import { Suspense } from "react";
import Link from "next/link";
import { ChevronRightIcon, PlusIcon, SproutIcon } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { EmptyState } from "@/components/empty-state";
import { OverallActivity } from "@/components/habits/activity";
import { LevelCard } from "@/components/habits/progression";
import { ArchiveButton } from "@/components/habits/habit-actions";
import { NewHabitDialog } from "@/components/habits/habit-dialog";
import { HabitBadge, habitIcons } from "@/components/habits/habit-visuals";
import { HabitListSkeleton, NoDatabase } from "@/components/habits/page-states";
import { Stat, StreakCount, StreakIcon, rateLabel } from "@/components/habits/streak";
import { Button } from "@/components/ui/button";
import { WorldLink } from "@/components/world/sections";
import { requireProfile } from "@/lib/auth/dal";
import { MAX_ACTIVE_HABITS, scheduleLabel } from "@/lib/habits/model";
import { streakLabel } from "@/lib/habits/streaks";
import { routes } from "@/lib/routes";

export const metadata = {
  title: "Progress · Habitum",
};

const focus = "outline-none focus-visible:ring-3 focus-visible:ring-ring/60";

async function Content() {
  const profile = await requireProfile();
  const { getOverview } = await import("@/lib/habits/data");
  const { habits, dayStreak, progress, activity } = await getOverview(profile);
  const active = habits.filter((h) => !h.archived);
  const archived = habits.filter((h) => h.archived);

  return (
    <div className="flex flex-col gap-8">
      {habits.length > 0 ? (
        <div className="flex flex-col gap-3">
          <LevelCard progress={progress} />
          <dl className="grid grid-cols-2 gap-4 rounded-[20px] border bg-card p-5">
            <Stat label={dayStreak.held ? "Day streak (held)" : "Day streak"} value={streakLabel(dayStreak.current, "day")} icon={<StreakIcon streak={dayStreak} className="size-5" />} />
            <Stat label="Best day streak" value={streakLabel(dayStreak.best, "day")} />
          </dl>
        </div>
      ) : null}

      {active.length === 0 ? (
        <EmptyState
          icon={SproutIcon}
          title={archived.length > 0 ? "No active habits" : "No habits yet"}
          text={archived.length > 0 ? "Add something new, or restore one of your archived habits." : "Add one small thing you'd like to do regularly. Your streaks will show up here."}
        >
          <NewHabitDialog activeCount={0} trigger={<Button size="lg" />}>
            <PlusIcon data-icon="inline-start" />
            {archived.length > 0 ? "New habit" : "Add your first habit"}
          </NewHabitDialog>
        </EmptyState>
      ) : (
        <section aria-labelledby="active-heading" className="flex flex-col gap-3">
          <div className="flex min-h-10 items-center justify-between gap-3">
            <h2 id="active-heading" className="text-lg font-semibold tracking-tight">
              Your habits <span className="ml-1 text-sm font-normal text-muted-foreground tabular-nums">{active.length} of {MAX_ACTIVE_HABITS}</span>
            </h2>
            {active.length < MAX_ACTIVE_HABITS ? (
              <NewHabitDialog activeCount={active.length} trigger={<Button className="h-10" />}>
                <PlusIcon data-icon="inline-start" />
                New habit
              </NewHabitDialog>
            ) : null}
          </div>
          <ul className="flex flex-col gap-2">
            {active.map((habit) => {
              const { streak, rate30 } = habit.stats;
              const details = [scheduleLabel(habit)];
              if (streak.held) details.push("Streak held");
              else if (rate30.percent !== null) details.push(`${rateLabel(rate30)}\u00a0over\u00a030\u00a0days`);
              return (
                <li key={habit.id}>
                  <Link href={routes.habit(habit.id)} className={`flex min-h-[68px] items-center gap-3 rounded-2xl border bg-card p-3 transition-colors hover:border-foreground/25 ${focus}`}>
                    <HabitBadge icon={habitIcons[habit.icon].icon} tone={habit.tone} className="size-10 rounded-xl" />
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="text-[15px] leading-5 font-medium break-words">{habit.name}</span>
                      <span className="text-[13px] leading-[18px] text-muted-foreground tabular-nums">{details.join(" · ")}</span>
                    </span>
                    <StreakCount streak={streak} />
                    <ChevronRightIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                  </Link>
                </li>
              );
            })}
          </ul>
          <p className="px-1 text-sm text-muted-foreground">
            {active.length < MAX_ACTIVE_HABITS
              ? "Open a habit to edit or archive it."
              : "You're at the limit. Open a habit to archive it and make room."}
          </p>
        </section>
      )}

      {habits.length > 0 ? (
        <>
          <WorldLink progress={progress} detail={`${progress.milestones.filter((m) => m.reachedOn).length} of ${progress.milestones.length} achievements · Goals and quests`} />
          <OverallActivity days={activity} />
        </>
      ) : null}

      {archived.length > 0 ? (
        <section aria-labelledby="archived-heading" className="flex flex-col gap-3">
          <h2 id="archived-heading" className="text-lg font-semibold tracking-tight">Archived</h2>
          <ul className="flex flex-col gap-2">
            {archived.map((habit) => (
              <li key={habit.id} className="flex items-center gap-2 rounded-2xl border bg-card p-1.5 pr-3 transition-colors hover:border-foreground/25">
                <Link href={routes.habit(habit.id)} className={`flex min-h-14 min-w-0 flex-1 items-center gap-3 rounded-xl p-1.5 ${focus}`}>
                  <HabitBadge icon={habitIcons[habit.icon].icon} tone={habit.tone} className="size-10 rounded-xl opacity-60 grayscale" />
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="text-[15px] leading-5 font-medium break-words">{habit.name}</span>
                    <span className="text-[13px] leading-[18px] text-muted-foreground tabular-nums">
                      {habit.stats.totalDone} {habit.stats.totalDone === 1 ? "check-in" : "check-ins"}
                    </span>
                  </span>
                </Link>
                <ArchiveButton compact archived habit={{ id: habit.id, name: habit.name }} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

export default function ProgressPage() {
  return (
    <AppShell narrow title="Progress" description="Streaks and completion rates across all your habits." current={routes.progress}>
      {process.env.DATABASE_URL ? (
        <Suspense fallback={<HabitListSkeleton />}>
          <Content />
        </Suspense>
      ) : (
        <NoDatabase />
      )}
    </AppShell>
  );
}
