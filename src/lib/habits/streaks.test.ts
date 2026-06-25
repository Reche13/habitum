import assert from "node:assert/strict";
import { test } from "node:test";
import type { ScheduleKind } from "./model.ts";
import { addDays, dayStreakBase, habitStats, streakBase, weekCountStart, withToday, type Period } from "./streaks.ts";

// 2026-12-07 is a Monday.
const MON = "2026-12-07";
const d = (n: number) => addDays(MON, n);
const p = (n: number, schedule: ScheduleKind | null = "DAILY", weeklyTarget: number | null = null): Period => ({ start: d(n), schedule, weeklyTarget });
const done = (...ns: number[]) => new Set(ns.map(d));

test("one miss holds a streak and the next hit continues it", () => {
  assert.deepEqual(habitStats([p(0)], done(0, 1), d(3), "DAILY").streak, { current: 2, best: 2, held: true, unit: "day" });
  assert.deepEqual(habitStats([p(0)], done(0, 1, 3), d(3), "DAILY").streak, { current: 3, best: 3, held: false, unit: "day" });
});

test("two misses in a row break the streak but keep the best", () => {
  const { streak, week } = habitStats([p(0)], done(0, 1, 4), d(5), "DAILY");
  assert.deepEqual(streak, { current: 1, best: 2, held: false, unit: "day" });
  assert.deepEqual(week.map((w) => w.status), ["off", "done", "done", "held", "missed", "done", "open"]);
});

test("an open today never counts as a miss", () => {
  assert.equal(habitStats([p(0)], done(0), d(1), "DAILY").streak.held, false);
});

test("weekends are neutral for weekday habits", () => {
  assert.equal(habitStats([p(3, "WEEKDAYS")], done(3, 4), d(7), "WEEKDAYS").streak.held, false);
  // Missing Friday and Monday is two in a row.
  assert.equal(habitStats([p(3, "WEEKDAYS")], done(3), d(8), "WEEKDAYS").streak.current, 0);
  assert.equal(withToday(streakBase([p(3, "WEEKDAYS")], done(3, 4), d(5), "WEEKDAYS"), true).current, 2);
});

test("weekly habits count weeks", () => {
  const periods = [p(0, "WEEKLY_COUNT", 2)];
  const history = done(0, 2, 8, 14);
  const base = streakBase(periods, history, d(16), "WEEKLY_COUNT");
  assert.deepEqual(base, { current: 1, best: 1, held: true, unit: "week", remaining: 1 });
  assert.deepEqual(withToday(base, true), { current: 2, best: 2, held: false, unit: "week" });
  assert.equal(withToday(streakBase(periods, done(0, 2), d(8), "WEEKLY_COUNT"), true).current, 1);
});

test("a partial first week can't count against a weekly habit", () => {
  const stats = habitStats([p(5, "WEEKLY_COUNT", 3)], done(7, 8, 9), d(14), "WEEKLY_COUNT");
  assert.equal(stats.streak.current, 1);
});

test("editing a schedule leaves earlier days alone", () => {
  // Missed Saturday and Sunday under DAILY still count after switching to WEEKDAYS.
  assert.equal(habitStats([p(4), p(7, "WEEKDAYS")], done(4), d(7), "WEEKDAYS").streak.current, 0);
});

test("switching between days and weeks starts a new streak", () => {
  const periods = [p(0), p(2, "WEEKLY_COUNT", 2)];
  assert.equal(habitStats(periods, done(0, 1), d(3), "WEEKLY_COUNT").streak.best, 0);
  assert.equal(weekCountStart(periods, d(3)), d(2));
  assert.equal(weekCountStart(periods, d(9)), d(7));
});

test("time spent archived is neutral", () => {
  assert.equal(habitStats([p(0), p(2, null), p(10)], done(0, 1), d(10), "DAILY").streak.current, 2);
});

test("completion rates skip an unfinished today and respect the window", () => {
  const stats = habitStats([p(0)], done(0, 1, 2, 10, 11, 12), d(16), "DAILY");
  assert.deepEqual(stats.rate7, { done: 3, expected: 6, percent: 50 });
  assert.equal(stats.rate30.expected, 16);
  assert.equal(habitStats([p(0)], done(), d(0), "DAILY").rate7.percent, null);
  assert.equal(habitStats([p(0, "WEEKLY_COUNT", 2)], done(0, 1, 2), d(7), "WEEKLY_COUNT").rate30.percent, 100);
});

test("the day streak counts showing up for any habit", () => {
  const histories = [
    { periods: [p(0)], done: done(0) },
    { periods: [p(0, "WEEKLY_COUNT", 1)], done: done(1) },
  ];
  assert.deepEqual(dayStreakBase(histories, d(3)), { current: 2, best: 2, held: true, unit: "day", remaining: 1 });
  assert.equal(dayStreakBase([{ periods: [p(0, "WEEKLY_COUNT", 1)], done: done(0) }], d(5)).current, 1);
});
