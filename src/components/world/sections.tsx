import type { ReactNode } from "react";
import Link from "next/link";
import {
  AppleIcon,
  CheckIcon,
  ChevronRightIcon,
  Flower2Icon,
  GiftIcon,
  HouseIcon,
  MountainIcon,
  MountainSnowIcon,
  PlusIcon,
  TentIcon,
  TreesIcon,
  WavesIcon,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Companion, Plant, Scene } from "@/components/world/art";
import { CustomizeDialog } from "@/components/world/customize";
import { GoalItem, NewGoalDialog, type GoalView } from "@/components/world/goals";
import { RewardLabel } from "@/components/world/reward";
import type { Habit } from "@/lib/habits/model";
import type { Progress as ProgressData } from "@/lib/habits/progression";
import { ACCESSORIES, MAX_GOALS, QUEST_REWARD, REGIONS, SKIES, companionName, growthAt, plural, stopsIn, type RegionId } from "@/lib/habits/world";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

const focus = "outline-none focus-visible:ring-3 focus-visible:ring-ring/60";

const regionIcons: Record<RegionId, LucideIcon> = {
  village: HouseIcon,
  meadow: Flower2Icon,
  orchard: AppleIcon,
  forest: TreesIcon,
  lakeside: WavesIcon,
  hills: MountainIcon,
  pass: TentIcon,
  summit: MountainSnowIcon,
};

function Heading({ id, children, note, action }: { id: string; children: ReactNode; note?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex min-h-10 flex-wrap items-center justify-between gap-x-3 gap-y-2">
      <h2 id={id} className="text-lg font-semibold tracking-tight">
        {children}
        {note ? <span className="ml-2 text-sm font-normal text-muted-foreground tabular-nums">{note}</span> : null}
      </h2>
      {action}
    </div>
  );
}

const toNext = ({ journey }: ProgressData) => `${plural(journey.left, "step")} to ${journey.next.name}`;

export function Journey({ progress }: { progress: ProgressData }) {
  const { journey, prefs, form, level, steps } = progress;
  const name = companionName(prefs);
  const nextUnlock = [...ACCESSORIES, ...SKIES]
    .flatMap((u) => ("level" in u.unlock && u.unlock.level > level.level ? [{ name: u.name, at: u.unlock.level }] : []))
    .sort((a, b) => a.at - b.at)[0];
  const ahead = [form.next && `Becomes ${/^[AEIOU]/.test(form.next.name) ? "an" : "a"} ${form.next.name} at level ${form.next.at}`, nextUnlock && `${nextUnlock.name} unlocks at level ${nextUnlock.at}`].filter(Boolean);

  return (
    <section aria-labelledby="journey-heading" className="overflow-hidden rounded-[24px] border bg-card">
      <Scene region={journey.region.id} sky={prefs.sky} kind={prefs.companion} form={form.index} accessory={prefs.accessory} className="h-52 sm:h-72" />
      <div className="grid gap-6 p-5 sm:p-6 md:grid-cols-2 md:gap-10">
        <div className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="journey-heading" className="text-lg font-semibold tracking-tight">{journey.region.name}</h2>
            <p className="text-sm text-muted-foreground tabular-nums">{plural(steps, "step")} so far</p>
          </div>
          <Progress value={steps - journey.from} max={journey.next.at - journey.from} aria-label={`Progress to ${journey.next.name}`} indicatorClassName="bg-foreground" />
          <p className="text-sm tabular-nums">
            <span className="font-medium">{toNext(progress)}.</span>{" "}
            <span className="text-muted-foreground">Each check-in is one step.</span>
          </p>
        </div>
        <div className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="min-w-0 truncate text-lg font-semibold tracking-tight">
              {name} <span className="ml-1 text-sm font-normal text-muted-foreground">{form.stage.name}</span>
            </h3>
            <p className="shrink-0 text-sm text-muted-foreground tabular-nums">Level {level.level} · {level.into}/{level.size} XP</p>
          </div>
          <Progress value={level.into} max={level.size} aria-label={`Progress to level ${level.level + 1}`} />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="min-w-0 flex-1 basis-48 text-sm text-muted-foreground">
              {ahead.length > 0 ? (
                <span className="flex gap-1.5"><GiftIcon aria-hidden className="mt-0.5 size-4 shrink-0" />{ahead.join(". ")}.</span>
              ) : (
                "Every form and level reward is unlocked."
              )}
            </p>
            <CustomizeDialog prefs={prefs} form={form.index} unlocked={progress.unlocked} region={journey.region.id} />
          </div>
        </div>
      </div>

      <div className="border-t px-5 py-5 sm:px-6">
        <ol aria-label="Journey map" className="grid grid-cols-4 gap-y-5 lg:grid-cols-8">
          {REGIONS.map((r, i) => {
            const Icon = regionIcons[r.id];
            const here = i === journey.index;
            const past = i < journey.index;
            return (
              <li key={r.id} aria-current={here ? "step" : undefined} className="relative flex flex-col items-center px-1 text-center">
                {i < REGIONS.length - 1 ? (
                  <span aria-hidden className={cn("absolute top-5 left-[calc(50%+20px)] w-[calc(100%-40px)] border-t-2", past ? "border-foreground/50" : "border-dashed border-foreground/20", i === 3 && "max-lg:hidden")} />
                ) : null}
                <span
                  aria-hidden
                  className={cn(
                    "relative flex size-10 items-center justify-center rounded-full border-2",
                    here ? "border-foreground bg-foreground text-background" : past ? "border-foreground/50 bg-card" : "border-dashed bg-card text-muted-foreground",
                  )}
                >
                  <Icon className="size-[18px]" />
                </span>
                <span className={cn("mt-2 text-[13px] leading-4", here ? "font-semibold" : past ? "font-medium" : "text-muted-foreground")}>{r.name}</span>
                <span className="mt-0.5 text-xs leading-4 text-muted-foreground tabular-nums">
                  {here ? "You are here" : past ? "Visited" : `${r.at.toLocaleString("en-US")} steps`}
                </span>
              </li>
            );
          })}
        </ol>
        {journey.nextRegion ? (
          <ol aria-label={`Stops in ${journey.region.name}`} className="mt-5 flex flex-wrap justify-center gap-2">
            {stopsIn(journey.index).map((s) => {
              const visited = steps >= s.at;
              return (
                <li key={s.name} className={cn("inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[13px] tabular-nums", visited ? "bg-foreground/6" : "border border-dashed text-muted-foreground", s.at === journey.next.at && "border-solid border-foreground/60 font-medium text-foreground")}>
                  {visited ? <CheckIcon aria-hidden className="size-3.5" /> : null}
                  {s.name}
                  {visited ? <span className="sr-only">, visited</span> : <span className="text-muted-foreground">{s.at}</span>}
                </li>
              );
            })}
          </ol>
        ) : null}
      </div>
    </section>
  );
}

export function Quests({ progress }: { progress: ProgressData }) {
  const { quests, daysLeft } = progress;
  return (
    <section aria-labelledby="quests-heading" className="flex min-w-0 flex-col gap-3">
      <Heading id="quests-heading" note={daysLeft === 0 ? "Ends today" : `${plural(daysLeft + 1, "day")} left`}>Weekly quests</Heading>
      <div className="rounded-[20px] border bg-card p-5">
        {quests.length === 0 ? (
          <p className="text-sm text-muted-foreground">New quests arrive on Monday.</p>
        ) : (
          <>
            <ul className="flex flex-col gap-5">
              {quests.map((q) => (
                <li key={q.kind} className="flex flex-col gap-2">
                  <div className="flex items-start justify-between gap-3 text-[15px] leading-5">
                    <p className={cn("min-w-0 font-medium break-words", q.done && "text-muted-foreground")}>{q.label}</p>
                    {q.done ? (
                      <span className="flex shrink-0 items-center gap-1 text-sm font-medium"><CheckIcon aria-hidden className="size-4 text-leaf" strokeWidth={3} />Done</span>
                    ) : (
                      <span className="shrink-0 text-sm text-muted-foreground tabular-nums">{q.progress}/{q.target}</span>
                    )}
                  </div>
                  <Progress value={q.progress} max={q.target} aria-label={q.label} indicatorClassName={q.done ? "bg-leaf" : "bg-foreground"} />
                </li>
              ))}
            </ul>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t pt-4 text-[13px] text-muted-foreground">
              <span>Each quest earns</span>
              <RewardLabel reward={QUEST_REWARD} />
            </div>
          </>
        )}
      </div>
    </section>
  );
}

export function Goals({ goals, habits, today, single = false, archived = false }: { goals: GoalView[]; habits: (Habit & { archived?: boolean })[]; today: string; single?: boolean; archived?: boolean }) {
  const byId = new Map(habits.map((h) => [h.id, h]));
  const open = habits.filter((h) => !h.archived && !archived);
  const active = goals.filter((g) => g.status === "active");
  const running = active.filter((g) => !byId.get(g.habitId)?.archived).length;
  const past = goals.filter((g) => g.status !== "active").reverse();
  const canAdd = open.length > 0 && running < MAX_GOALS;
  const item = (g: GoalView) => {
    const habit = byId.get(g.habitId);
    return habit ? <GoalItem key={g.id} goal={g} habit={habit} today={today} paused={archived || habit.archived} /> : null;
  };
  const add = (primary: boolean) => (
    <NewGoalDialog habits={open} today={today} trigger={<Button variant={primary && !single ? "default" : "outline"} className="h-10" />}>
      <PlusIcon data-icon="inline-start" />
      New goal
    </NewGoalDialog>
  );

  return (
    <section aria-labelledby="goals-heading" className="flex min-w-0 flex-col gap-3">
      <Heading id="goals-heading" note={!single && running > 0 ? `${running} of ${MAX_GOALS}` : undefined} action={canAdd && active.length > 0 ? add(true) : undefined}>
        Goals
      </Heading>
      {active.length > 0 ? (
        <ul className="flex flex-col gap-2">{active.map(item)}</ul>
      ) : canAdd ? (
        <div className="flex flex-col items-start gap-4 rounded-[20px] border border-dashed p-5">
          <p className="text-sm text-muted-foreground">
            {single ? "Give this habit a finish line and earn bonus XP when you get there." : "Give a habit a finish line, like 500 pages or 20 workouts. Reaching it earns bonus XP and steps."}
          </p>
          {add(true)}
        </div>
      ) : null}
      {past.length > 0 ? (
        <details className="group" open={single || active.length === 0}>
          <summary className={cn("flex h-10 w-fit cursor-pointer list-none items-center gap-1.5 rounded-full pr-3 text-sm font-medium text-muted-foreground hover:text-foreground [&::-webkit-details-marker]:hidden", focus)}>
            <ChevronRightIcon aria-hidden className="size-4 transition-transform duration-200 group-open:rotate-90 motion-reduce:transition-none" />
            Finished goals ({past.length})
          </summary>
          <ul className="mt-2 flex flex-col gap-2">{past.map(item)}</ul>
        </details>
      ) : null}
    </section>
  );
}

export function growthLabel(count: number) {
  const { next } = growthAt(count);
  return next ? `${plural(next.at - count, "more check-in")} to grow` : "Fully grown";
}

export function Garden({ plants }: { plants: ProgressData["plants"] }) {
  if (plants.length === 0) return null;
  return (
    <section aria-labelledby="garden-heading" className="flex flex-col gap-3">
      <div>
        <h2 id="garden-heading" className="text-lg font-semibold tracking-tight">Garden</h2>
        <p className="mt-0.5 text-sm text-muted-foreground">Each habit grows a plant. Missed days pause growth and nothing wilts.</p>
      </div>
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
        {plants.map((p) => {
          const { index, stage } = growthAt(p.count);
          return (
            <li key={p.id}>
              <Link href={routes.habit(p.id)} className={cn("flex h-full flex-col overflow-hidden rounded-[20px] border bg-card transition-colors hover:border-foreground/25", focus)}>
                <span className="flex h-32 items-end justify-center bg-scene-far pb-2">
                  <Plant tone={p.tone} stage={index} className="h-28" />
                </span>
                <span className="flex flex-col gap-0.5 p-3.5">
                  <span className="text-[15px] leading-5 font-medium break-words">{p.name}</span>
                  <span className="text-[13px] leading-[18px] text-muted-foreground">{stage.name}</span>
                  <span className="text-[13px] leading-[18px] text-muted-foreground tabular-nums">{growthLabel(p.count)}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function WorldLink({ progress, detail }: { progress: ProgressData; detail?: string }) {
  const { prefs, form, quests, goals } = progress;
  const goal = goals.filter((g) => g.status === "active").sort((a, b) => b.progress / b.target - a.progress / a.target)[0];
  const questsDone = quests.filter((q) => q.done).length;
  const line = detail ?? (goal ? `${goal.title}: ${Math.floor((goal.progress / goal.target) * 100)}%` : quests.length > 0 ? `${questsDone} of ${quests.length} weekly quests done` : "Visit your world");
  return (
    <Link href={routes.world} className={cn("flex items-center gap-3 rounded-[20px] border bg-card p-3.5 pr-4 transition-colors hover:border-foreground/25", focus)}>
      <span aria-hidden className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-scene-sky">
        <Companion kind={prefs.companion} form={form.index} accessory={prefs.accessory} className="size-10" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-[15px] leading-5 font-medium tabular-nums">{toNext(progress)}</span>
        <span className="truncate text-[13px] leading-[18px] text-muted-foreground tabular-nums">{line}</span>
      </span>
      <span className="sr-only">Open your world</span>
      <ChevronRightIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
    </Link>
  );
}
