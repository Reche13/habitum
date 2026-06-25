import type { ProgressBase } from "./progression";
import type { Day, HabitStats, StreakBase } from "./streaks";

export const MAX_ACTIVE_HABITS = 7;
export const MAX_TARGET = 1000;
export const MAX_COUNT = 9999;

export const TONES = ["leaf", "sky", "sun", "coral"] as const;
export type Tone = (typeof TONES)[number];

export const HABIT_ICONS = [
  "sprout",
  "walk",
  "book",
  "water",
  "workout",
  "stretch",
  "write",
  "music",
  "cook",
  "sleep",
  "calm",
  "code",
] as const;
export type HabitIcon = (typeof HABIT_ICONS)[number];

export type HabitType = "BOOLEAN" | "COUNT";
export type ScheduleKind = "DAILY" | "WEEKDAYS" | "WEEKLY_COUNT";

export type Habit = {
  id: string;
  name: string;
  type: HabitType;
  target: number | null;
  unit: string | null;
  schedule: ScheduleKind;
  weeklyTarget: number | null;
  cue: string | null;
  tinyVersion: string | null;
  tone: Tone;
  icon: HabitIcon;
};

export type CheckInInput = { value: number; tiny: boolean };
export type CheckInState = CheckInInput & { completed: boolean };

export type TodayHabit = Habit & {
  checkIn: CheckInState;
  doneEarlierThisWeek: number;
  streak: StreakBase;
  /** The six days before today. */
  recent: Day[];
};

export type HabitSummary = Habit & { archived: boolean; stats: HabitStats };
export type HeatmapDay = Day & { checkIn: CheckInState | null };

export type TodayData = {
  date: string;
  timezone: string;
  greeting: string;
  dateLabel: string;
  habits: TodayHabit[];
  activeCount: number;
  archivedCount: number;
  dayStreak: StreakBase;
  /** True when a habit archived today was already done today. */
  doneOffList: boolean;
  progress: ProgressBase;
};

export function scheduleLabel(habit: Pick<Habit, "schedule" | "weeklyTarget">) {
  if (habit.schedule === "WEEKDAYS") return "Weekdays";
  if (habit.schedule === "WEEKLY_COUNT") {
    return habit.weeklyTarget === 1 ? "Once a week" : `${habit.weeklyTarget} times a week`;
  }
  return "Every day";
}

export const EMPTY_CHECK_IN: CheckInState = { value: 0, tiny: false, completed: false };

export function toTone(value: string): Tone {
  return (TONES as readonly string[]).includes(value) ? (value as Tone) : "leaf";
}

export function toHabitIcon(value: string): HabitIcon {
  return (HABIT_ICONS as readonly string[]).includes(value) ? (value as HabitIcon) : "sprout";
}

export function goalOf(habit: Pick<Habit, "type" | "target">) {
  return habit.type === "COUNT" ? Math.max(1, habit.target ?? 1) : 1;
}

export function stepOf(habit: Pick<Habit, "type" | "target">) {
  const goal = goalOf(habit);
  if (goal <= 12) return 1;
  if (goal <= 60) return 5;
  if (goal <= 150) return 10;
  if (goal <= 500) return 25;
  return 50;
}

export function deriveCheckIn(
  habit: Pick<Habit, "type" | "target" | "tinyVersion">,
  input: CheckInInput,
): CheckInState {
  const goal = goalOf(habit);
  const value = habit.type === "COUNT" ? Math.min(MAX_COUNT, Math.max(0, Math.trunc(input.value))) : input.value > 0 ? 1 : 0;
  if (value >= goal) return { value, tiny: false, completed: true };
  if (input.tiny && habit.tinyVersion) return { value, tiny: true, completed: true };
  return { value, tiny: false, completed: false };
}

export function isEmptyCheckIn(state: CheckInState) {
  return state.value === 0 && !state.completed;
}

// Dates are "YYYY-MM-DD" strings in the user's timezone.

export function isValidTimezone(timezone: string) {
  if (!timezone || timezone.length > 64) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: timezone });
    return true;
  } catch {
    return false;
  }
}

export function localDateIn(timezone: string, now: Date) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const get = (type: string) => parts.find((part) => part.type === type)?.value;
  return `${get("year")}-${get("month")}-${get("day")}`;
}

export function localHourIn(timezone: string, now: Date) {
  return Number(
    new Intl.DateTimeFormat("en-US", { timeZone: timezone, hour: "numeric", hourCycle: "h23" }).format(now),
  );
}

/** Postgres `date` columns round-trip as UTC midnight. */
export function toDbDate(date: string) {
  return new Date(`${date}T00:00:00.000Z`);
}

export function fromDbDate(date: Date) {
  return date.toISOString().slice(0, 10);
}

export function weekStartOf(date: string) {
  const day = toDbDate(date);
  day.setUTCDate(day.getUTCDate() - ((day.getUTCDay() + 6) % 7));
  return fromDbDate(day);
}

export function isDueOn(
  habit: Pick<Habit, "schedule" | "weeklyTarget">,
  date: string,
  doneEarlierThisWeek = 0,
) {
  if (habit.schedule === "WEEKDAYS") {
    const weekday = toDbDate(date).getUTCDay();
    return weekday >= 1 && weekday <= 5;
  }
  if (habit.schedule === "WEEKLY_COUNT") {
    return doneEarlierThisWeek < (habit.weeklyTarget ?? 1);
  }
  return true;
}

export function greetingFor(hour: number, name: string | null) {
  const part = hour >= 5 && hour < 12 ? "morning" : hour >= 12 && hour < 17 ? "afternoon" : "evening";
  const first = name?.trim().split(/\s+/)[0];
  return first ? `Good ${part}, ${first}.` : `Good ${part}.`;
}

export function dateLabelFor(date: string) {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(toDbDate(date));
}
