import { Suspense } from "react";
import { PlusIcon, SproutIcon } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { EmptyState } from "@/components/empty-state";
import { NewHabitDialog } from "@/components/habits/habit-dialog";
import { NoDatabase } from "@/components/habits/page-states";
import { Milestones } from "@/components/habits/progression";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Garden, Goals, Journey, Quests } from "@/components/world/sections";
import { requireProfile } from "@/lib/auth/dal";
import { routes } from "@/lib/routes";

export const metadata = {
  title: "World · Habitum",
};

async function Content() {
  const profile = await requireProfile();
  const { getOverview } = await import("@/lib/habits/data");
  const { habits, progress } = await getOverview(profile);

  if (habits.length === 0) {
    return (
      <EmptyState icon={SproutIcon} title="Your world is waiting" text="Add a habit to meet your companion, plant your first seed and set off on the journey.">
        <NewHabitDialog activeCount={0} trigger={<Button size="lg" />}>
          <PlusIcon data-icon="inline-start" />
          Add your first habit
        </NewHabitDialog>
      </EmptyState>
    );
  }

  const list = habits.map(({ id, name, type, target, unit, schedule, weeklyTarget, cue, tinyVersion, tone, icon, archived }) => ({ id, name, type, target, unit, schedule, weeklyTarget, cue, tinyVersion, tone, icon, archived }));
  return (
    <div className="flex flex-col gap-10">
      <Journey progress={progress} />
      <div className="grid items-start gap-10 md:grid-cols-2 md:gap-6">
        <Goals goals={progress.goals} habits={list} today={progress.date} />
        <Quests progress={progress} />
      </div>
      <Garden plants={progress.plants} />
      <Milestones milestones={progress.milestones} />
    </div>
  );
}

function Loading() {
  return (
    <div role="status" aria-label="Loading your world" className="flex flex-col gap-10">
      <Skeleton className="h-[560px] rounded-[24px] md:h-[600px]" />
      <div className="grid gap-6 md:grid-cols-2">
        <Skeleton className="h-56 rounded-[20px]" />
        <Skeleton className="h-56 rounded-[20px]" />
      </div>
    </div>
  );
}

export default function WorldPage() {
  return (
    <AppShell title="Your world" description="Every check-in moves your companion along and helps your garden grow." current={routes.world}>
      {process.env.DATABASE_URL ? (
        <Suspense fallback={<Loading />}>
          <Content />
        </Suspense>
      ) : (
        <NoDatabase />
      )}
    </AppShell>
  );
}
