import { goalOf, weekStartOf, type CheckInState, type Habit, type HabitIcon, type Tone } from "./model.ts";
import { addDays, daySteps, periodOn, plannedDays, tallyDays, withToday, type History, type Period, type StreakBase } from "./streaks.ts";
import {
  ACCESSORIES,
  DEFAULT_PREFS,
  MILESTONES,
  QUEST_REWARD,
  SKIES,
  daysBetween,
  formAt,
  goalAmount,
  goalReward,
  inGoal,
  isUnlocked,
  journeyAt,
  measureGoal,
  plural,
  type Goal,
  type Metric,
  type Milestone,
  type MilestoneId,
  type Quest,
  type QuestPlan,
  type Reward,
  type WorldPrefs,
} from "./world.ts";

export const FULL_XP = 10;
export const TINY_XP = 5;

type Tracked = Pick<Habit, "type" | "target">;

export function xpFor(habit: Tracked, state: CheckInState) {
  if (state.completed && !state.tiny) return FULL_XP;
  const partial = state.value > 0 ? Math.min(FULL_XP - 1, Math.max(1, Math.round((state.value / goalOf(habit)) * FULL_XP))) : 0;
  return state.completed ? Math.max(TINY_XP, partial) : partial;
}

export type Level = { level: number; into: number; size: number };

export function levelFor(xp: number): Level {
  let level = 1;
  let size = 50;
  let into = Math.max(0, xp);
  while (into >= size) {
    into -= size;
    size += 25;
    level += 1;
  }
  return { level, into, size };
}

export type Entry = CheckInState & { habitId: string };
export type XpHistory = History & {
  id: string;
  name: string;
  tone: Tone;
  icon: HabitIcon;
  archived: boolean;
  /** In date order. */
  entries: (CheckInState & { date: string; xp: number })[];
};

/**
 * Up to three quests for the week starting `week`. They depend only on the
 * schedules in force on the first active day of that week, so past rewards
 * stay put and habits added later join the following week.
 */
export function questsFor(week: string, habits: { id: string; name: string; periods: Period[] }[]): QuestPlan[] {
  const end = addDays(week, 6);
  let from: string | null = null;
  for (const h of habits) {
    if (periodOn(h.periods, week)) {
      from = week;
      break;
    }
    for (const p of h.periods) if (p.schedule && p.start > week && p.start <= end && (!from || p.start < from)) from = p.start;
  }
  if (!from) return [];
  const start = from;

  const plans = habits
    .flatMap((h) => {
      const period = periodOn(h.periods, start);
      if (!period) return [];
      const { planned, open } = plannedDays(period, start, end);
      return planned > 0 ? [{ id: h.id, name: h.name, planned, open }] : [];
    })
    .sort((a, b) => a.id.localeCompare(b.id));
  if (plans.length === 0) return [];

  const planned = plans.reduce((n, p) => n + p.planned, 0);
  const open = new Set(plans.flatMap((p) => p.open));
  const possibleDays = Math.min(open.size, Math.max(...plans.map((p) => Math.min(p.open.length, p.planned))));
  const share = (n: number, f: number) => Math.max(1, Math.ceil(n * f));

  const quests: QuestPlan[] = [];
  const checkins = share(planned, 0.6);
  quests.push({ kind: "checkins", label: `Check in ${plural(checkins, "time")}`, target: checkins, habitId: null });
  const days = share(possibleDays, 0.6);
  if (days > 1) quests.push({ kind: "days", label: `Show up on ${days} days`, target: days, habitId: null });

  const turn = Math.floor(daysBetween("2026-01-05", week) / 7);
  const pick = (n: number) => ((turn % n) + n) % n;
  const saturday = addDays(week, 5);
  const options: QuestPlan[] = [];
  const focus = plans[pick(plans.length)];
  if (plans.length > 1) {
    const times = share(focus.planned, 0.7);
    options.push({ kind: "focus", label: `${focus.name}: ${plural(times, "time")}`, target: times, habitId: focus.id });
  }
  const full = share(planned, 0.4);
  if (full < checkins || plans.length === 1) options.push({ kind: "full", label: `${plural(full, "full check-in")} without the tiny version`, target: full, habitId: null });
  if (open.has(saturday) || open.has(end)) options.push({ kind: "weekend", label: "Check in on the weekend", target: 1, habitId: null });

  for (let i = 0; i < options.length && quests.length < 3; i++) quests.push(options[(pick(options.length) + i) % options.length]);
  return quests;
}

function questGain(q: QuestPlan, e: Entry, date: string, firstOfDay: boolean) {
  if (!e.completed) return 0;
  switch (q.kind) {
    case "checkins": return 1;
    case "days": return firstOfDay ? 1 : 0;
    case "focus": return e.habitId === q.habitId ? 1 : 0;
    case "full": return e.tiny ? 0 : 1;
    case "weekend": return daysBetween(weekStartOf(date), date) >= 5 ? 1 : 0;
  }
}

type GoalBase = Goal & { before: number; reachedOn: string | null };
type QuestBase = QuestPlan & { before: number };
type PlantBase = { id: string; name: string; tone: Tone; icon: HabitIcon; before: number };

export type ProgressBase = {
  date: string;
  xp: number;
  steps: number;
  streak: StreakBase;
  offListDone: boolean;
  /** Check-ins from habits archived today after being logged. */
  offList: (Entry & { xp: number })[];
  counts: Record<Metric, number>;
  comebackReady: boolean;
  earned: Partial<Record<MilestoneId, string>>;
  goals: GoalBase[];
  quests: QuestBase[];
  plants: PlantBase[];
  prefs: WorldPrefs;
};

export function progressBase(histories: XpHistory[], today: string, goals: Goal[] = [], prefs: WorldPrefs = DEFAULT_PREFS): ProgressBase {
  let xp = 0;
  const offList: ProgressBase["offList"] = [];
  const done: (Entry & { date: string; nth: number })[] = [];
  const plants: PlantBase[] = [];
  const byId = new Map(histories.map((h) => [h.id, h]));
  const events: Record<Metric, { date: string; value: number }[]> = { checkins: [], streak: [], perfect: [], quests: [], goals: [], comeback: [], habit: [], steps: [] };
  const bonusSteps: { date: string; steps: number }[] = [];
  const award = (date: string, reward: Reward) => {
    xp += reward.xp;
    bonusSteps.push({ date, steps: reward.steps });
  };

  for (const h of histories) {
    let n = 0;
    for (const e of h.entries) {
      if (e.date === today && h.archived) offList.push({ habitId: h.id, value: e.value, tiny: e.tiny, completed: e.completed, xp: e.xp });
      if (e.date >= today) continue;
      xp += e.xp;
      if (e.completed) done.push({ habitId: h.id, date: e.date, value: e.value, tiny: e.tiny, completed: true, nth: ++n });
    }
    if (!h.archived) plants.push({ id: h.id, name: h.name, tone: h.tone, icon: h.icon, before: n });
  }
  done.sort((a, b) => a.date.localeCompare(b.date));

  let bestHabit = 0;
  done.forEach((e, i) => {
    events.checkins.push({ date: e.date, value: i + 1 });
    if (e.nth > bestHabit) events.habit.push({ date: e.date, value: (bestHabit = e.nth) });
  });

  const goalDates: string[] = [];
  const goalBases = goals.map((g) => {
    const { total, reachedOn } = measureGoal(g, (byId.get(g.habitId)?.entries ?? []).filter((e) => e.date < today));
    if (reachedOn) {
      award(reachedOn, goalReward(g));
      goalDates.push(reachedOn);
    }
    return { ...g, before: total, reachedOn };
  });

  const thisWeek = weekStartOf(today);
  const weeks = new Map<string, typeof done>();
  for (const e of done) {
    const w = weekStartOf(e.date);
    const list = weeks.get(w);
    if (list) list.push(e);
    else weeks.set(w, [e]);
  }
  const questDates: string[] = [];
  let quests: QuestBase[] = [];
  for (const [week, list] of weeks) {
    const state = questsFor(week, histories).map((q) => ({ ...q, before: 0 }));
    list.forEach((e, i) => {
      for (const q of state) {
        if (q.before >= q.target) continue;
        q.before += questGain(q, e, e.date, list[i - 1]?.date !== e.date);
        if (q.before >= q.target) {
          award(e.date, QUEST_REWARD);
          questDates.push(e.date);
        }
      }
    });
    if (week === thisWeek) quests = state;
  }
  if (!weeks.has(thisWeek)) quests = questsFor(thisWeek, histories).map((q) => ({ ...q, before: 0 }));

  const running = (dates: string[]) => dates.sort().map((date, i) => ({ date, value: i + 1 }));
  const perfect = [...tallyDays(histories, addDays(today, -1))].filter(([, t]) => t.done === t.due).map(([d]) => d);
  events.goals = running(goalDates);
  events.quests = running(questDates);
  events.perfect = running(perfect);

  const walk = daySteps(histories, today);
  for (const s of walk.steps) {
    events.streak.push({ date: s.date, value: s.streak });
    if (s.comeback) events.comeback.push({ date: s.date, value: 1 });
  }

  let steps = 0;
  for (const s of [...done.map((e) => ({ date: e.date, steps: 1 })), ...bonusSteps].sort((a, b) => a.date.localeCompare(b.date))) {
    steps += s.steps;
    events.steps.push({ date: s.date, value: steps });
  }

  const earned: ProgressBase["earned"] = {};
  for (const m of MILESTONES) {
    const hit = events[m.metric].find((e) => e.value >= m.goal);
    if (hit) earned[m.id] = hit.date;
  }

  return {
    date: today,
    xp,
    steps,
    streak: walk.streak,
    offListDone: offList.some((e) => e.completed),
    offList,
    counts: {
      checkins: done.length,
      streak: walk.streak.current,
      perfect: perfect.length,
      quests: questDates.length,
      goals: goalDates.length,
      comeback: 0,
      habit: bestHabit,
      steps,
    },
    comebackReady: walk.comebackReady,
    earned,
    goals: goalBases,
    quests,
    plants,
    prefs,
  };
}

export type TodayProgress = { xp: number; due: number; entries: Entry[] };
export type GoalStatus = "active" | "reached" | "ended";

export function progressWithToday(base: ProgressBase, today: TodayProgress) {
  const entries: Entry[] = [...base.offList, ...today.entries];
  const listedDone = today.entries.filter((e) => e.completed).length;
  const done = entries.filter((e) => e.completed);
  const anyDone = done.length > 0;
  const streak = withToday(base.streak, anyDone);
  const entryFor = (id: string) => entries.find((e) => e.habitId === id);

  let todayXp = base.offList.reduce((sum, e) => sum + e.xp, today.xp);
  let steps = base.steps + done.length;
  const award = (reward: Reward) => {
    todayXp += reward.xp;
    steps += reward.steps;
  };
  const counts = { ...base.counts, checkins: base.counts.checkins + done.length, streak: streak.current };
  if (today.due > 0 && listedDone === today.due) counts.perfect += 1;
  if (base.comebackReady && anyDone) counts.comeback = 1;

  const goals = base.goals.map(({ before, reachedOn: earlier, ...g }) => {
    const entry = entryFor(g.habitId);
    const total = before + (entry && inGoal(g, base.date) ? goalAmount(g, entry) : 0);
    const reachedOn = earlier ?? (total >= g.target ? base.date : null);
    if (reachedOn && !earlier) {
      award(goalReward(g));
      counts.goals += 1;
    }
    const status: GoalStatus = reachedOn ? "reached" : g.end && g.end < base.date ? "ended" : "active";
    return { ...g, progress: Math.min(total, g.target), reachedOn, status };
  });

  const quests: Quest[] = base.quests.map(({ before, ...q }) => {
    const total = done.reduce((n, e, i) => n + questGain(q, e, base.date, i === 0), before);
    if (before < q.target && total >= q.target) {
      award(QUEST_REWARD);
      counts.quests += 1;
    }
    return { ...q, progress: Math.min(total, q.target), done: total >= q.target };
  });

  const plants = base.plants.map(({ before, ...p }) => {
    const count = before + (entryFor(p.id)?.completed ? 1 : 0);
    counts.habit = Math.max(counts.habit, count);
    return { ...p, count };
  });
  counts.steps = steps;

  const milestones: Milestone[] = MILESTONES.map((m) => {
    const value = counts[m.metric];
    const reachedOn = base.earned[m.id] ?? (value >= m.goal ? base.date : null);
    return { ...m, progress: reachedOn ? m.goal : value, reachedOn };
  });

  const xp = base.xp + todayXp;
  const level = levelFor(xp);
  const has = (id: MilestoneId) => Boolean(milestones.find((m) => m.id === id)?.reachedOn);
  const unlocked = [...ACCESSORIES, ...SKIES].filter((u) => isUnlocked(u.unlock, level.level, has)).map((u) => u.id as string);
  const prefs: WorldPrefs = {
    ...base.prefs,
    accessory: base.prefs.accessory && unlocked.includes(base.prefs.accessory) ? base.prefs.accessory : null,
    sky: unlocked.includes(base.prefs.sky) ? base.prefs.sky : "day",
  };

  return {
    date: base.date,
    xp,
    todayXp,
    level,
    milestones,
    steps,
    journey: journeyAt(steps),
    form: formAt(level.level),
    goals,
    quests,
    daysLeft: 6 - daysBetween(weekStartOf(base.date), base.date),
    plants,
    unlocked,
    prefs,
  };
}

export type Progress = ReturnType<typeof progressWithToday>;
