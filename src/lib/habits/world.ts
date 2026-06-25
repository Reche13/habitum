import { goalOf, toDbDate, type Habit } from "./model.ts";

export type Reward = { xp: number; steps: number };

export const QUEST_REWARD: Reward = { xp: 20, steps: 3 };

export const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString("en-US")} ${n === 1 ? one : many}`;

export function shortDate(date: string, year = false) {
  return new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "short", day: "numeric", year: year ? "numeric" : undefined }).format(toDbDate(date));
}

export function daysBetween(from: string, to: string) {
  return Math.round((toDbDate(to).getTime() - toDbDate(from).getTime()) / 86_400_000);
}

export const REGIONS = [
  { id: "village", name: "Village", at: 0, stops: ["Bakery", "Old well", "Village gate"] },
  { id: "meadow", name: "Meadow", at: 10, stops: ["Clover patch", "Beehives", "Windmill"] },
  { id: "orchard", name: "Orchard", at: 40, stops: ["Apple rows", "Cider press", "Scarecrow"] },
  { id: "forest", name: "Forest", at: 100, stops: ["Mossy log", "Mushroom ring", "Hollow oak"] },
  { id: "lakeside", name: "Lakeside", at: 200, stops: ["Reed bank", "Wooden pier", "Boathouse"] },
  { id: "hills", name: "Hills", at: 400, stops: ["Stone wall", "Shepherd's hut", "Lookout"] },
  { id: "pass", name: "Mountain pass", at: 700, stops: ["Rope bridge", "Waterfall", "Base camp"] },
  { id: "summit", name: "Summit", at: 1200, stops: [] },
] as const;

export type RegionId = (typeof REGIONS)[number]["id"];
export type Stop = { name: string; at: number };

export function stopsIn(index: number): Stop[] {
  const region = REGIONS[index];
  const next = REGIONS[index + 1];
  if (!next) return [];
  return region.stops.map((name, i) => ({ name, at: region.at + Math.round(((next.at - region.at) * (i + 1)) / (region.stops.length + 1)) }));
}

const BEYOND = 50;

export function journeyAt(steps: number) {
  let index = 0;
  REGIONS.forEach((r, i) => {
    if (steps >= r.at) index = i;
  });
  const region = REGIONS[index];
  const nextRegion = REGIONS[index + 1] ?? null;
  let from: number = region.at;
  let next: Stop;
  if (nextRegion) {
    const ahead = [...stopsIn(index), { name: nextRegion.name, at: nextRegion.at }];
    next = ahead.find((s) => s.at > steps)!;
    for (const s of ahead) if (s.at <= steps) from = s.at;
  } else {
    from = region.at + Math.floor((steps - region.at) / BEYOND) * BEYOND;
    next = { name: `Cairn ${(from - region.at) / BEYOND + 1}`, at: from + BEYOND };
  }
  return { index, region, nextRegion, from, next, left: next.at - steps };
}

function stageAt<T extends { at: number }>(stages: readonly T[], value: number) {
  let index = 0;
  stages.forEach((s, i) => {
    if (value >= s.at) index = i;
  });
  return { index, stage: stages[index], next: stages[index + 1] ?? null };
}

/** Companion forms, by level. */
export const FORMS = [
  { name: "Hatchling", at: 1 },
  { name: "Wanderer", at: 3 },
  { name: "Explorer", at: 6 },
  { name: "Pathfinder", at: 10 },
  { name: "Guardian", at: 15 },
  { name: "Legend", at: 20 },
] as const;
export const formAt = (level: number) => stageAt(FORMS, level);

/** Plant stages, by check-ins on one habit. */
export const GROWTH = [
  { name: "Seed", at: 0 },
  { name: "Sprout", at: 1 },
  { name: "Seedling", at: 5 },
  { name: "Budding", at: 15 },
  { name: "In bloom", at: 30 },
  { name: "Flourishing", at: 60 },
  { name: "Magnificent", at: 100 },
] as const;
export const growthAt = (count: number) => stageAt(GROWTH, count);

export const MAX_GOALS = 3;
export const MIN_EFFORT = 3;
export const MAX_GOAL_TARGET = 100_000;
export const MAX_GOAL_DAYS = 366;

export type Goal = {
  id: string;
  habitId: string;
  title: string;
  target: number;
  byAmount: boolean;
  effort: number;
  start: string;
  end: string | null;
};

type GoalHabit = Pick<Habit, "name" | "type" | "target" | "unit">;

export const minGoalTarget = (habit: GoalHabit, byAmount: boolean) => (byAmount ? goalOf(habit) * MIN_EFFORT : MIN_EFFORT);
export const goalEffort = (habit: GoalHabit, target: number, byAmount: boolean) => (byAmount ? Math.floor(target / goalOf(habit)) : target);

export function goalReward({ effort }: Pick<Goal, "effort">): Reward {
  return { xp: Math.min(200, effort * 5), steps: Math.min(30, Math.max(1, Math.round(effort / 3))) };
}

export function goalUnit(habit: GoalHabit, byAmount: boolean, n: number) {
  if (byAmount) return habit.unit ?? "in total";
  return n === 1 ? "check-in" : "check-ins";
}

export function defaultGoalTitle(habit: GoalHabit, target: number, byAmount: boolean) {
  const n = target.toLocaleString("en-US");
  const title = byAmount ? `${habit.name}: ${n}${habit.unit ? ` ${habit.unit}` : ""}` : `${habit.name} ${n} times`;
  return title.length > 60 ? `${title.slice(0, 59)}…` : title;
}

export function inGoal(goal: Pick<Goal, "start" | "end">, date: string) {
  return date >= goal.start && (!goal.end || date <= goal.end);
}

export function goalAmount(goal: Pick<Goal, "byAmount">, entry: { value: number; completed: boolean }) {
  return goal.byAmount ? entry.value : entry.completed ? 1 : 0;
}

/** `entries` must be in date order. */
export function measureGoal(goal: Goal, entries: { date: string; value: number; completed: boolean }[]) {
  let total = 0;
  for (const e of entries) {
    if (!inGoal(goal, e.date)) continue;
    total += goalAmount(goal, e);
    if (total >= goal.target) return { total, reachedOn: e.date as string | null };
  }
  return { total, reachedOn: null as string | null };
}

export type QuestKind = "checkins" | "days" | "focus" | "full" | "weekend";
export type QuestPlan = { kind: QuestKind; label: string; target: number; habitId: string | null };
export type Quest = QuestPlan & { progress: number; done: boolean };

export type Metric = "checkins" | "streak" | "perfect" | "quests" | "goals" | "comeback" | "habit" | "steps";

export const MILESTONES = [
  { id: "first", title: "First check-in", text: "Complete any habit.", metric: "checkins", goal: 1 },
  { id: "checkins10", title: "10 check-ins", text: "Check in 10 times.", metric: "checkins", goal: 10 },
  { id: "quest1", title: "First quest", text: "Finish a weekly quest.", metric: "quests", goal: 1 },
  { id: "streak7", title: "7-day streak", text: "Reach a 7-day streak.", metric: "streak", goal: 7 },
  { id: "perfect7", title: "7 perfect days", text: "Finish everything due on 7 days.", metric: "perfect", goal: 7 },
  { id: "goal1", title: "First goal", text: "Reach one of your goals.", metric: "goals", goal: 1 },
  { id: "comeback", title: "Welcome back", text: "Come back after 3 missed days.", metric: "comeback", goal: 1 },
  { id: "habit30", title: "Rooted", text: "Check in 30 times on one habit.", metric: "habit", goal: 30 },
  { id: "checkins100", title: "100 check-ins", text: "Check in 100 times.", metric: "checkins", goal: 100 },
  { id: "quest10", title: "10 quests", text: "Finish 10 weekly quests.", metric: "quests", goal: 10 },
  { id: "streak30", title: "30-day streak", text: "Reach a 30-day streak.", metric: "streak", goal: 30 },
  { id: "perfect30", title: "30 perfect days", text: "Finish everything due on 30 days.", metric: "perfect", goal: 30 },
  { id: "goal5", title: "5 goals", text: "Reach 5 of your goals.", metric: "goals", goal: 5 },
  { id: "habit100", title: "Old growth", text: "Check in 100 times on one habit.", metric: "habit", goal: 100 },
  { id: "checkins500", title: "500 check-ins", text: "Check in 500 times.", metric: "checkins", goal: 500 },
  { id: "quest50", title: "50 quests", text: "Finish 50 weekly quests.", metric: "quests", goal: 50 },
  { id: "streak100", title: "100-day streak", text: "Reach a 100-day streak.", metric: "streak", goal: 100 },
  { id: "summit", title: "Top of the world", text: "Reach the Summit.", metric: "steps", goal: 1200 },
] as const satisfies readonly { id: string; title: string; text: string; metric: Metric; goal: number }[];

export type MilestoneId = (typeof MILESTONES)[number]["id"];
export type Milestone = (typeof MILESTONES)[number] & { progress: number; reachedOn: string | null };

export const COMPANIONS = [
  { id: "moss", name: "Moss", kind: "Sproutling" },
  { id: "ember", name: "Ember", kind: "Fox kit" },
  { id: "pip", name: "Pip", kind: "Owlet" },
] as const;
export type CompanionId = (typeof COMPANIONS)[number]["id"];

type Unlock = { level: number } | { milestone: MilestoneId };

export const ACCESSORIES = [
  { id: "scarf", name: "Scarf", unlock: { level: 2 } },
  { id: "flower", name: "Flower", unlock: { milestone: "checkins10" } },
  { id: "glasses", name: "Glasses", unlock: { level: 5 } },
  { id: "medal", name: "Medal", unlock: { milestone: "goal1" } },
  { id: "hat", name: "Explorer hat", unlock: { level: 8 } },
  { id: "bandana", name: "Bandana", unlock: { milestone: "quest10" } },
  { id: "crown", name: "Crown", unlock: { level: 12 } },
  { id: "halo", name: "Halo", unlock: { milestone: "streak30" } },
] as const satisfies readonly { id: string; name: string; unlock: Unlock }[];
export type AccessoryId = (typeof ACCESSORIES)[number]["id"];

export const SKIES = [
  { id: "day", name: "Daytime", unlock: { level: 1 } },
  { id: "dawn", name: "Dawn", unlock: { level: 4 } },
  { id: "golden", name: "Golden hour", unlock: { level: 7 } },
  { id: "night", name: "Starry night", unlock: { level: 11 } },
] as const satisfies readonly { id: string; name: string; unlock: Unlock }[];
export type SkyId = (typeof SKIES)[number]["id"];

export function isUnlocked(unlock: Unlock, level: number, earned: (id: MilestoneId) => boolean) {
  return "level" in unlock ? level >= unlock.level : earned(unlock.milestone);
}

export function unlockLabel(unlock: Unlock) {
  return "level" in unlock ? `Level ${unlock.level}` : MILESTONES.find((m) => m.id === unlock.milestone)!.title;
}

export type WorldPrefs = { companion: CompanionId; name: string; accessory: AccessoryId | null; sky: SkyId };
export const DEFAULT_PREFS: WorldPrefs = { companion: "moss", name: "", accessory: null, sky: "day" };
export const MAX_COMPANION_NAME = 20;

export function toPrefs(raw: unknown): WorldPrefs {
  const p = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  return {
    companion: COMPANIONS.find((c) => c.id === p.companion)?.id ?? DEFAULT_PREFS.companion,
    name: typeof p.name === "string" ? p.name.slice(0, MAX_COMPANION_NAME) : "",
    accessory: ACCESSORIES.find((a) => a.id === p.accessory)?.id ?? null,
    sky: SKIES.find((s) => s.id === p.sky)?.id ?? DEFAULT_PREFS.sky,
  };
}

export function companionName(prefs: Pick<WorldPrefs, "companion" | "name">) {
  return prefs.name || COMPANIONS.find((c) => c.id === prefs.companion)!.name;
}
