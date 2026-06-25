import { Suspense, cache, type ReactNode } from "react";
import Link from "next/link";
import { ArchiveIcon, ArrowLeftIcon, CalendarDaysIcon, ClockIcon, SearchXIcon, SproutIcon, TargetIcon } from "lucide-react";
import { z } from "zod";
import { AppShell } from "@/components/app-shell";
import { EmptyState } from "@/components/empty-state";
import { HabitActivity, activityStats } from "@/components/habits/activity";
import { HabitActions } from "@/components/habits/habit-actions";
import { HabitBadge, habitIcons } from "@/components/habits/habit-visuals";
import { HabitDetailSkeleton, NoDatabase } from "@/components/habits/page-states";
import { HeldNote, Stat, StreakIcon, WeekStrip, rateLabel } from "@/components/habits/streak";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Plant } from "@/components/world/art";
import { Goals, growthLabel } from "@/components/world/sections";
import { growthAt } from "@/lib/habits/world";
import { requireClaims } from "@/lib/auth/dal";
import { scheduleLabel } from "@/lib/habits/model";
import { streakLabel } from "@/lib/habits/streaks";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

export const metadata = {
  title: "Habit · Habitum",
};

type Props = { params: Promise<{ habitId: string }> };

const loadHabit = cache(async (habitId: string) => {
  const claims = await requireClaims();
  if (!z.uuid().safeParse(habitId).success) return null;
  const { getHabit } = await import("@/lib/habits/data");
  return getHabit(claims.sub, habitId);
});

function Chip({ children }: { children: ReactNode }) {
  return (
    <li className="inline-flex min-h-8 max-w-full items-center gap-1.5 rounded-full bg-foreground/6 px-3 py-1 text-[13px] font-medium [&_svg]:size-3.5 [&_svg]:shrink-0 [&_svg]:text-muted-foreground">
      {children}
    </li>
  );
}

async function Title({ params }: Props) {
  return (await loadHabit((await params).habitId))?.name ?? "Habit not found";
}

async function Description({ params }: Props) {
  const habit = await loadHabit((await params).habitId);
  if (!habit) return "It may belong to another account, or the link is wrong.";
  if (habit.archived) {
    return (
      <span className="inline-flex items-center gap-2">
        <ArchiveIcon aria-hidden className="size-4 shrink-0" />
        Archived. Restore it to pick up where you left off.
      </span>
    );
  }
  const n = habit.stats.totalDone;
  return n === 0 ? "No check-ins yet." : `${n} ${n === 1 ? "check-in" : "check-ins"} so far.`;
}

async function Content({ params }: Props) {
  const summary = await loadHabit((await params).habitId);
  if (!summary) {
    return (
      <EmptyState icon={SearchXIcon} title="Nothing here" text="Your habits are all listed on the Progress page.">
        <Link href={routes.progress} className={buttonVariants()}>Go to Progress</Link>
      </EmptyState>
    );
  }

  const { archived, stats, heatmap, goals, today, ...habit } = summary;
  const { streak, rate7, rate30, week } = stats;
  const dueToday = week.at(-1)?.status === "open";

  return (
    <div className="flex flex-col gap-4">
      <div className="mb-2">
        <HabitActions habit={habit} archived={archived} />
      </div>

      <section aria-labelledby="streak-heading" className="flex flex-col gap-5 rounded-[20px] border bg-card p-5">
        <div className="flex items-center gap-3">
          <HabitBadge icon={habitIcons[habit.icon].icon} tone={habit.tone} className="size-10 rounded-xl" />
          <div>
            <h2 id="streak-heading" className="font-semibold">Last 7 days</h2>
            <p className="text-[13px] text-muted-foreground">
              {streak.unit === "week" ? "Your streak counts weeks. One missed week is forgiven." : "One missed day is forgiven. Two in a row reset the streak."}
            </p>
          </div>
        </div>
        <WeekStrip week={week} tone={habit.tone} weekly={streak.unit === "week"} />
        {streak.held && !archived ? (
          <HeldNote>
            {streak.unit === "week"
              ? "You missed the last week's target. Hit this week's to keep going."
              : dueToday
                ? "You missed the last scheduled day. Check in today to keep going."
                : "You missed the last scheduled day. Check in on the next one to keep going."}
          </HeldNote>
        ) : null}
      </section>

      <HabitActivity habit={habit} days={heatmap}>
        <dl className={activityStats}>
          {archived ? (
            <Stat label="Total check-ins" value={String(stats.totalDone)} />
          ) : (
            <Stat label="Current streak" value={streakLabel(streak.current, streak.unit)} icon={<StreakIcon streak={streak} className="size-5" />} />
          )}
          <Stat label="Best streak" value={streakLabel(streak.best, streak.unit)} />
          <Stat label="7-day completion" value={rateLabel(rate7)} />
          <Stat label="30-day completion" value={rateLabel(rate30)} />
        </dl>
      </HabitActivity>

      <section aria-labelledby="plan-heading" className="rounded-[20px] border bg-card p-5">
        <h2 id="plan-heading" className="font-semibold">The plan</h2>
        <ul className="mt-3 flex flex-wrap gap-2">
          {habit.type === "COUNT" ? (
            <Chip><TargetIcon aria-hidden /><span className="min-w-0 break-words">Target: {habit.target}{habit.unit ? ` ${habit.unit}` : ""}</span></Chip>
          ) : null}
          <Chip><CalendarDaysIcon aria-hidden />{scheduleLabel(habit)}</Chip>
          {habit.cue ? <Chip><ClockIcon aria-hidden /><span className="min-w-0 break-words"><span className="sr-only">Cue: </span>{habit.cue}</span></Chip> : null}
          {habit.tinyVersion ? (
            <Chip><SproutIcon aria-hidden /><span className="min-w-0 break-words"><span className="text-muted-foreground">Tiny version:</span> {habit.tinyVersion}</span></Chip>
          ) : null}
        </ul>
      </section>

      {archived ? null : (
        <section aria-labelledby="plant-heading" className="flex items-center gap-4 rounded-[20px] border bg-card p-4">
          <span aria-hidden className="flex size-20 shrink-0 items-end justify-center rounded-2xl bg-scene-far pb-1">
            <Plant tone={habit.tone} stage={growthAt(stats.totalDone).index} className="h-[72px]" />
          </span>
          <div className="min-w-0">
            <h2 id="plant-heading" className="font-semibold">Your garden plant</h2>
            <p className="mt-0.5 text-sm text-muted-foreground tabular-nums">{growthAt(stats.totalDone).stage.name} · {growthLabel(stats.totalDone)}</p>
            <Link href={routes.world} className="mt-1 inline-block rounded-sm text-sm font-medium underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/60">Visit your world</Link>
          </div>
        </section>
      )}
      {archived && goals.length === 0 ? null : (
        <div className="mt-4">
          <Goals single goals={goals} habits={[habit]} today={today} archived={archived} />
        </div>
      )}
    </div>
  );
}

export default function HabitDetailPage({ params }: Props) {
  if (!process.env.DATABASE_URL) {
    return (
      <AppShell narrow title="Habit" description="History and stats for a single habit." current={routes.progress}>
        <NoDatabase />
      </AppShell>
    );
  }
  return (
    <AppShell
      narrow
      current={routes.progress}
      back={
        <Link href={routes.progress} className={cn(buttonVariants({ variant: "ghost" }), "-mb-1 -ml-3.5 self-start text-muted-foreground")}>
          <ArrowLeftIcon data-icon="inline-start" />
          Progress
        </Link>
      }
      title={
        <Suspense fallback={<Skeleton className="h-12 w-64 max-w-full sm:h-15 sm:w-80" />}>
          <Title params={params} />
        </Suspense>
      }
      description={
        <Suspense fallback={<Skeleton className="h-6 w-44" />}>
          <Description params={params} />
        </Suspense>
      }
    >
      <Suspense fallback={<HabitDetailSkeleton />}>
        <Content params={params} />
      </Suspense>
    </AppShell>
  );
}
