import { EMPTY_CHECK_IN, deriveCheckIn, goalOf, type CheckInState, type Habit, type HeatmapDay, type TodayHabit } from "@/lib/habits/model";
import { progressBase, progressWithToday, xpFor, type XpHistory } from "@/lib/habits/progression";
import { HEATMAP_DAYS, addDays, dayHistory, habitStats, streakBase, type Period } from "@/lib/habits/streaks";
import { DEFAULT_PREFS, goalEffort } from "@/lib/habits/world";

/** A Tuesday, so no quest finishes today and the XP shown is just the check-ins. */
export const SAMPLE_TODAY = "2026-12-15";
const start = addDays(SAMPLE_TODAY, -(HEATMAP_DAYS - 1));
const periods: Period[] = [{ start, schedule: "DAILY", weeklyTarget: null }];

const base = { type: "BOOLEAN", target: null, unit: null, schedule: "DAILY", weeklyTarget: null, tinyVersion: null } as const;

export const sampleHabits = {
  walk: { ...base, id: "walk", name: "Morning walk", cue: "After coffee", icon: "walk", tone: "leaf" },
  read: { ...base, id: "read", name: "Read", type: "COUNT", target: 20, unit: "pages", cue: "After dinner", tinyVersion: "Read 2 pages", icon: "book", tone: "sky" },
  practice: { ...base, id: "practice", name: "Practice guitar", cue: "After work", icon: "music", tone: "coral" },
  stretch: { ...base, id: "stretch", name: "Stretch", cue: "Before bed", tinyVersion: "One stretch", icon: "stretch", tone: "sun" },
} satisfies Record<string, Habit>;

export type SampleHabit = keyof typeof sampleHabits;
export const sampleIds = Object.keys(sampleHabits) as SampleHabit[];

// Days before today. F full, T tiny, P partly done, . missed.
const recent: Record<SampleHabit, string> = {
  walk: "..FFFFFFFFFFFFFFFF",
  read: "..FFFFFTFFFFFFF.FFFFFFFFTFFF..FFTFFFFF.FFFTFF",
  practice: "..FFFFFFFF.FF",
  stretch: "..FFFF",
};
const breaks = new Set([17, 18, 58, 59, 60]);

function pastMark(id: SampleHabit, ago: number) {
  const tail = recent[id];
  if (breaks.has(ago)) return ".";
  if (ago <= tail.length) return tail[tail.length - ago];
  const noise = (Math.imul(ago * 7 + sampleIds.indexOf(id) + 1, 2654435761) >>> 16) % 100;
  const missRate = 8 + (ago / HEATMAP_DAYS) * 35;
  if (noise < missRate) return id === "read" && noise % 3 === 0 ? "P" : ".";
  if (sampleHabits[id].tinyVersion && noise > 82) return "T";
  return "F";
}

function stateFor(habit: Habit, mark: string): CheckInState {
  if (mark === "F") return deriveCheckIn(habit, { value: goalOf(habit), tiny: false });
  if (mark === "T") return deriveCheckIn(habit, { value: 0, tiny: true });
  if (mark === "P") return deriveCheckIn(habit, { value: 10, tiny: false });
  return EMPTY_CHECK_IN;
}

const histories = Object.fromEntries(
  sampleIds.map((id) => {
    const habit: Habit = sampleHabits[id];
    const entries: XpHistory["entries"] = [];
    for (let ago = HEATMAP_DAYS - 1; ago >= 1; ago--) {
      const state = stateFor(habit, pastMark(id, ago));
      if (state !== EMPTY_CHECK_IN) entries.push({ ...state, date: addDays(SAMPLE_TODAY, -ago), xp: xpFor(habit, state) });
    }
    const done = new Set(entries.filter((e) => e.completed).map((e) => e.date));
    const history: XpHistory = { id, name: habit.name, tone: habit.tone, icon: habit.icon, archived: false, periods, done, entries };
    return [id, history];
  }),
) as Record<SampleHabit, XpHistory>;

export const initialChecks: Record<string, CheckInState> = {
  walk: stateFor(sampleHabits.walk, "F"),
  read: stateFor(sampleHabits.read, "F"),
  practice: EMPTY_CHECK_IN,
  stretch: EMPTY_CHECK_IN,
};

export const sampleRows: TodayHabit[] = sampleIds.map((id) => ({
  ...sampleHabits[id],
  checkIn: initialChecks[id],
  doneEarlierThisWeek: 0,
  streak: streakBase(periods, histories[id].done, SAMPLE_TODAY, "DAILY"),
  recent: dayHistory(periods, histories[id].done, SAMPLE_TODAY, "DAILY").slice(0, -1),
}));

const progress = progressBase(
  sampleIds.map((id) => histories[id]),
  SAMPLE_TODAY,
  [{ id: "goal", habitId: "read", title: "Finish two books", target: 500, byAmount: true, effort: goalEffort(sampleHabits.read, 500, true), start: addDays(SAMPLE_TODAY, -17), end: null }],
  { ...DEFAULT_PREFS, accessory: "scarf" },
);

export function sampleProgress(checks: Record<string, CheckInState> = initialChecks) {
  return progressWithToday(progress, {
    xp: sampleIds.reduce((sum, id) => sum + xpFor(sampleHabits[id], checks[id]), 0),
    entries: sampleIds.map((id) => ({ ...checks[id], habitId: id })),
    due: sampleIds.length,
  });
}

export const sampleDayStreak = progress.streak;

export const heldExample = (() => {
  const habit: Habit = { ...base, id: "calm", name: "Meditate", cue: "After lunch", icon: "calm", tone: "leaf" };
  const done = new Set(Array.from({ length: 18 }, (_, i) => addDays(SAMPLE_TODAY, -(i + 2))));
  return { habit, ...habitStats([{ start: addDays(SAMPLE_TODAY, -19), schedule: "DAILY", weeklyTarget: null }], done, SAMPLE_TODAY, "DAILY") };
})();

export function sampleDetail(id: SampleHabit) {
  const { done, entries } = histories[id];
  const today = initialChecks[id];
  const all = new Set(done);
  if (today.completed) all.add(SAMPLE_TODAY);
  const byDate = new Map<string, CheckInState>(entries.map((e) => [e.date, e]));
  if (today !== EMPTY_CHECK_IN) byDate.set(SAMPLE_TODAY, today);
  const days: HeatmapDay[] = dayHistory(periods, all, SAMPLE_TODAY, "DAILY", HEATMAP_DAYS).map((d) => ({ ...d, checkIn: byDate.get(d.date) ?? null }));
  return { stats: habitStats(periods, all, SAMPLE_TODAY, "DAILY"), days };
}
