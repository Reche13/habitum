import { fromDbDate, toDbDate, weekStartOf, type ScheduleKind } from "./model.ts";

export type Period = { start: string; schedule: ScheduleKind | null; weeklyTarget: number | null };
export type StreakUnit = "day" | "week";

export type Streak = {
  current: number;
  best: number;
  /** True while the latest closed period was a forgiven miss. */
  held: boolean;
  unit: StreakUnit;
};

/** Streak before today, plus what today needs to extend it. */
export type StreakBase = Streak & { remaining: number };

export type DayStatus = "done" | "held" | "missed" | "off" | "open";
export type Rate = { done: number; expected: number; percent: number | null };

export type HabitStats = {
  streak: Streak;
  rate7: Rate;
  rate30: Rate;
  week: Day[];
  totalDone: number;
};

export function addDays(date: string, days: number) {
  const d = toDbDate(date);
  d.setUTCDate(d.getUTCDate() + days);
  return fromDbDate(d);
}

export function unitOf(schedule: ScheduleKind): StreakUnit {
  return schedule === "WEEKLY_COUNT" ? "week" : "day";
}

export function weekCountStart(periods: Period[], today: string) {
  const week = weekStartOf(today);
  const last = periods.at(-1);
  return last && last.start > week ? last.start : week;
}

function scheduledOn(schedule: ScheduleKind, date: string) {
  if (schedule !== "WEEKDAYS") return true;
  const weekday = toDbDate(date).getUTCDay();
  return weekday >= 1 && weekday <= 5;
}

type Segment = { period: Period; start: string; end: string; cutShort: boolean };

function segments(periods: Period[], today: string): Segment[] {
  const sorted = [...periods].sort((a, b) => a.start.localeCompare(b.start));
  return sorted.flatMap((period, i) => {
    const next = sorted[i + 1];
    const cutShort = Boolean(next && next.start <= today);
    const end = cutShort ? addDays(next.start, -1) : today;
    return period.start <= end ? [{ period, start: period.start, end, cutShort }] : [];
  });
}

function* days(from: string, to: string) {
  for (let d = from; d <= to; d = addDays(d, 1)) yield d;
}

class Run {
  current = 0;
  best = 0;
  held = false;

  hit() {
    this.current += 1;
    this.best = Math.max(this.best, this.current);
    this.held = false;
  }

  /** Returns true when this miss was forgiven. */
  miss() {
    if (this.current > 0 && !this.held) {
      this.held = true;
      return true;
    }
    this.current = 0;
    this.held = false;
    return false;
  }

  snapshot(unit: StreakUnit): Streak {
    return { current: this.current, best: this.best, held: this.held, unit };
  }
}

type Slot = { date: string; unit: StreakUnit; hit: boolean; open: boolean; remaining: number; neutral: boolean };

function slots(periods: Period[], done: Set<string>, today: string): Slot[] {
  const out: Slot[] = [];
  for (const seg of segments(periods, today)) {
    const { schedule, weeklyTarget } = seg.period;
    if (!schedule) continue;

    if (schedule !== "WEEKLY_COUNT") {
      for (const date of days(seg.start, seg.end)) {
        if (!scheduledOn(schedule, date)) continue;
        const hit = done.has(date);
        out.push({ date, unit: "day", hit, open: date === today, remaining: 1, neutral: false });
      }
      continue;
    }

    for (let week = weekStartOf(seg.start); week <= seg.end; week = addDays(week, 7)) {
      const weekEnd = addDays(week, 6);
      const from = week < seg.start ? seg.start : week;
      const to = weekEnd > seg.end ? seg.end : weekEnd;
      const count = [...days(from, to)].filter((d) => done.has(d)).length;
      const target = weeklyTarget ?? 1;
      const hit = count >= target;
      const open = !seg.cutShort && weekEnd >= today;
      // A week that started late or was cut short can't count against you.
      const partial = from > week || (!open && to < weekEnd);
      out.push({ date: from, unit: "week", hit, open, remaining: Math.max(0, target - count), neutral: partial });
    }
  }
  return out;
}

function evaluate(list: Slot[], unit: StreakUnit) {
  let run = new Run();
  let runUnit: StreakUnit | null = null;
  // Covers the whole history, including runs from before a unit switch.
  const status = new Map<string, DayStatus>();
  let base: StreakBase | null = null;

  for (const slot of list) {
    if (slot.unit !== runUnit) {
      run = new Run();
      runUnit = slot.unit;
    }
    if (slot.open) {
      base = { ...run.snapshot(unit), remaining: slot.remaining };
    }
    let result: DayStatus | null = null;
    if (slot.hit) {
      run.hit();
      result = "done";
    } else if (slot.open) {
      result = "open";
    } else if (!slot.neutral) {
      result = run.miss() ? "held" : "missed";
    }
    if (result && slot.unit === "day") status.set(slot.date, result);
  }
  if (runUnit !== unit) {
    run = new Run();
    base = null;
  }
  return { streak: run.snapshot(unit), base: base ?? { ...run.snapshot(unit), remaining: Infinity }, status };
}

/**
 * Streak state before today's check-in. `done` must not include today.
 * `remaining` is how many more check-ins extend the streak.
 */
export function streakBase(periods: Period[], done: Set<string>, today: string, schedule: ScheduleKind): StreakBase {
  const { base } = evaluate(slots(periods, done, today), unitOf(schedule));
  return Number.isFinite(base.remaining) ? base : { ...base, remaining: 99 };
}

export function withToday(base: StreakBase, completedToday: boolean): Streak {
  const { remaining, ...streak } = base;
  if (!completedToday || remaining > 1) return streak;
  const current = streak.current + 1;
  return { ...streak, current, best: Math.max(streak.best, current), held: false };
}

function rate(periods: Period[], done: Set<string>, today: string, window: number): Rate {
  const windowStart = addDays(today, -(window - 1));
  let got = 0;
  let expected = 0;

  for (const seg of segments(periods, today)) {
    const { schedule, weeklyTarget } = seg.period;
    const from = seg.start > windowStart ? seg.start : windowStart;
    if (!schedule || from > seg.end) continue;

    if (schedule !== "WEEKLY_COUNT") {
      for (const d of days(from, seg.end)) {
        if (!scheduledOn(schedule, d)) continue;
        if (done.has(d)) {
          got += 1;
          expected += 1;
        } else if (d !== today) expected += 1;
      }
      continue;
    }

    const target = weeklyTarget ?? 1;
    for (let week = weekStartOf(from); week <= seg.end; week = addDays(week, 7)) {
      const weekEnd = addDays(week, 6);
      const a = week < from ? from : week;
      const b = weekEnd > seg.end ? seg.end : weekEnd;
      const covered = [...days(a, b)];
      const count = covered.filter((d) => done.has(d)).length;
      const share = (target * covered.length) / 7;
      // While the week is still running, only what's been done so far counts.
      const running = !seg.cutShort && weekEnd >= today;
      const due = running ? Math.min(count, share) : share;
      got += Math.min(count, due);
      expected += due;
    }
  }

  return { done: got, expected, percent: expected > 0 ? Math.round((got / expected) * 100) : null };
}

export const HEATMAP_DAYS = 90;
export type Day = { date: string; status: DayStatus };

function lastDays(count: number, done: Set<string>, status: Map<string, DayStatus>, today: string): Day[] {
  return [...days(addDays(today, -(count - 1)), today)].map((date) => ({
    date,
    status: done.has(date) ? "done" : (status.get(date) ?? "off"),
  }));
}

export function dayHistory(periods: Period[], done: Set<string>, today: string, schedule: ScheduleKind, count = 7) {
  return lastDays(count, done, evaluate(slots(periods, done, today), unitOf(schedule)).status, today);
}

export function habitStats(periods: Period[], done: Set<string>, today: string, schedule: ScheduleKind): HabitStats {
  const { streak, status } = evaluate(slots(periods, done, today), unitOf(schedule));
  const week = lastDays(7, done, status, today);
  return { streak, rate7: rate(periods, done, today, 7), rate30: rate(periods, done, today, 30), week, totalDone: done.size };
}

export type History = { periods: Period[]; done: Set<string> };
export type DayTally = { done: number; due: number };

/**
 * How many habits were due and done on each day up to `until`. Mirrors the
 * Today list: a weekly habit is due until that week's target is met.
 */
export function tallyDays(histories: History[], until: string) {
  const tally = new Map<string, DayTally>();
  for (const { periods, done } of histories) {
    for (const seg of segments(periods, until)) {
      const { schedule, weeklyTarget } = seg.period;
      if (!schedule) continue;
      let week = "";
      let count = 0;
      for (const date of days(seg.start, seg.end)) {
        if (!scheduledOn(schedule, date)) continue;
        if (schedule === "WEEKLY_COUNT") {
          const start = weekStartOf(date);
          if (start !== week) {
            week = start;
            count = 0;
          }
          if (count >= (weeklyTarget ?? 1)) continue;
        }
        const hit = done.has(date);
        if (hit) count += 1;
        const day = tally.get(date) ?? { done: 0, due: 0 };
        day.due += 1;
        if (hit) day.done += 1;
        tally.set(date, day);
      }
    }
  }
  return tally;
}

export function overallHistory(histories: History[], today: string) {
  const tally = tallyDays(histories, today);
  return [...days(addDays(today, -(HEATMAP_DAYS - 1)), today)].map((date) => ({
    date,
    ...(tally.get(date) ?? { done: 0, due: 0 }),
  }));
}

export function periodOn(periods: Period[], date: string) {
  let found: Period | null = null;
  for (const p of periods) if (p.start <= date && (!found || p.start >= found.start)) found = p;
  return found?.schedule ? found : null;
}

export function plannedDays({ schedule, weeklyTarget }: Period, from: string, to: string) {
  if (!schedule) return { planned: 0, open: [] as string[] };
  const open = [...days(from, to)].filter((d) => scheduledOn(schedule, d));
  const planned = schedule === "WEEKLY_COUNT" ? Math.min(open.length, Math.max(1, Math.round(((weeklyTarget ?? 1) * open.length) / 7))) : open.length;
  return { planned, open };
}

export type DayStep = { date: string; streak: number; comeback: boolean };

export function daySteps(histories: History[], today: string) {
  const steps: DayStep[] = [];
  let missed = 0;
  let started = false;
  const run = walkDays(
    histories,
    today,
    (date, streak) => {
      steps.push({ date, streak, comeback: started && missed >= 3 });
      missed = 0;
      started = true;
    },
    () => (missed += 1),
  );
  return { steps, streak: { ...run.snapshot("day"), remaining: 1 } as StreakBase, comebackReady: started && missed >= 3 };
}

/**
 * Overall streak for showing up at all. A day is only required when some
 * daily or weekday habit was scheduled. `histories` must exclude today.
 */
export function dayStreakBase(histories: History[], today: string): StreakBase {
  return { ...walkDays(histories, today).snapshot("day"), remaining: 1 };
}

function walkDays(histories: History[], today: string, onHit?: (date: string, current: number) => void, onMiss?: () => void) {
  const anyDone = new Set<string>();
  const required = new Set<string>();
  const yesterday = addDays(today, -1);
  for (const { periods, done } of histories) {
    for (const d of done) if (d < today) anyDone.add(d);
    for (const seg of segments(periods, today)) {
      const { schedule } = seg.period;
      if (!schedule || schedule === "WEEKLY_COUNT") continue;
      for (const d of days(seg.start, seg.end < yesterday ? seg.end : yesterday)) {
        if (scheduledOn(schedule, d)) required.add(d);
      }
    }
  }
  const run = new Run();
  for (const d of [...new Set([...anyDone, ...required])].sort()) {
    if (anyDone.has(d)) {
      run.hit();
      onHit?.(d, run.current);
    } else {
      run.miss();
      onMiss?.();
    }
  }
  return run;
}

export function streakLabel(count: number, unit: StreakUnit) {
  return `${count} ${unit}${count === 1 ? "" : "s"}`;
}
