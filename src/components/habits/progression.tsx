import {
  AwardIcon,
  CalendarCheckIcon,
  CalendarHeartIcon,
  CompassIcon,
  CrownIcon,
  FlagIcon,
  FlameIcon,
  FootprintsIcon,
  GemIcon,
  GiftIcon,
  MapIcon,
  MedalIcon,
  MountainSnowIcon,
  RotateCcwIcon,
  RouteIcon,
  SproutIcon,
  TreeDeciduousIcon,
  TrophyIcon,
  type LucideIcon,
} from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { Shelf } from "@/components/world/shelf";
import { FULL_XP, TINY_XP, type Progress as ProgressData } from "@/lib/habits/progression";
import { ACCESSORIES, shortDate, type MilestoneId } from "@/lib/habits/world";
import { cn } from "@/lib/utils";

export const milestoneIcons: Record<MilestoneId, LucideIcon> = {
  first: FootprintsIcon,
  checkins10: RouteIcon,
  quest1: CompassIcon,
  streak7: FlameIcon,
  perfect7: CalendarCheckIcon,
  goal1: FlagIcon,
  comeback: RotateCcwIcon,
  habit30: SproutIcon,
  checkins100: MedalIcon,
  quest10: MapIcon,
  streak30: TrophyIcon,
  perfect30: CalendarHeartIcon,
  goal5: AwardIcon,
  habit100: TreeDeciduousIcon,
  checkins500: GemIcon,
  quest50: GiftIcon,
  streak100: CrownIcon,
  summit: MountainSnowIcon,
};

export function LevelCard({ progress }: { progress: ProgressData }) {
  const { level, into, size } = progress.level;
  return (
    <section aria-labelledby="level-heading" className="rounded-[20px] border bg-card p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="level-heading" className="text-lg font-semibold tracking-tight tabular-nums">Level {level}</h2>
        <p className="text-sm text-muted-foreground tabular-nums">{into} / {size} XP</p>
      </div>
      <Progress value={into} max={size} aria-label={`Progress to level ${level + 1}`} className="mt-3" />
      <p className="mt-3 text-[13px] leading-5 text-muted-foreground tabular-nums">
        {progress.todayXp > 0 ? `${progress.todayXp} XP today, ` : ""}
        {progress.xp.toLocaleString("en-US")} XP in total. A check-in earns {FULL_XP} and a tiny version earns {TINY_XP}.
      </p>
    </section>
  );
}

export function Milestones({ milestones }: { milestones: ProgressData["milestones"] }) {
  const reached = milestones.filter((m) => m.reachedOn).sort((a, b) => b.reachedOn!.localeCompare(a.reachedOn!));
  const locked = milestones.filter((m) => !m.reachedOn).sort((a, b) => b.progress / b.goal - a.progress / a.goal);
  const upcoming = Math.min(locked.length, Math.max(3, 6 - reached.length));
  const latest = reached.slice(0, 6 - upcoming);
  const ordered = [...latest, ...locked.slice(0, upcoming), ...reached.slice(latest.length), ...locked.slice(upcoming)];
  return (
    <section aria-labelledby="milestones-heading" className="flex flex-col gap-3">
      <h2 id="milestones-heading" className="text-lg font-semibold tracking-tight">
        Achievements <span className="ml-2 text-sm font-normal text-muted-foreground tabular-nums">{reached.length} of {milestones.length}</span>
      </h2>
      <Shelf items={ordered.map((m) => {
          const Icon = milestoneIcons[m.id];
          const reward = ACCESSORIES.find((a) => "milestone" in a.unlock && a.unlock.milestone === m.id);
          return (
            <li key={m.id} className={cn("flex items-center gap-3 rounded-2xl border p-3.5", m.reachedOn ? "bg-card" : "border-dashed")}>
              <span
                aria-hidden
                className={cn(
                  "flex size-10 shrink-0 items-center justify-center rounded-xl",
                  m.reachedOn ? "bg-sun/16 text-sun" : "bg-foreground/6 text-muted-foreground",
                )}
              >
                <Icon className="size-[18px]" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[15px] leading-5 font-medium">{m.title}</p>
                <p className="mt-0.5 text-[13px] leading-[18px] text-muted-foreground">
                  {m.reachedOn ? `Reached ${shortDate(m.reachedOn, true)}` : m.text}
                </p>
                {!m.reachedOn && reward ? <p className="text-[13px] leading-[18px] text-muted-foreground">Unlocks: {reward.name}</p> : null}
              </div>
              {!m.reachedOn && m.goal > 1 ? (
                <span className="text-sm text-muted-foreground tabular-nums">
                  {m.progress}/{m.goal}
                </span>
              ) : null}
            </li>
          );
        })} />
    </section>
  );
}
