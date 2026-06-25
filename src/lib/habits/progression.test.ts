import assert from "node:assert/strict";
import { test } from "node:test";
import { deriveCheckIn } from "./model.ts";
import { levelFor, progressBase, progressWithToday, questsFor, xpFor, type Progress, type XpHistory } from "./progression.ts";
import { addDays, dayHistory, overallHistory, tallyDays, type Period } from "./streaks.ts";
import { DEFAULT_PREFS, QUEST_REWARD, REGIONS, formAt, goalReward, growthAt, journeyAt, stopsIn, toPrefs, type Goal } from "./world.ts";

const d = (n: number) => addDays("2026-12-07", n); // Monday
const daily: Period[] = [{ start: d(0), schedule: "DAILY", weeklyTarget: null }];
const count = { type: "COUNT", target: 20, tinyVersion: "2 pages" } as const;
const xp = (value: number, tiny = false) => xpFor(count, deriveCheckIn(count, { value, tiny }));
const yes = { value: 1, tiny: false, completed: true };
const hist = (ns: number[], periods = daily, archived = false, id = "a"): XpHistory => ({
  id,
  name: `Habit ${id}`,
  tone: "leaf",
  icon: "sprout",
  periods,
  archived,
  done: new Set(ns.map(d)),
  entries: ns.map((n) => ({ ...yes, date: d(n), xp: 10 })),
});
const upTo = (n: number) => Array.from({ length: n }, (_, i) => i);
const idle = { xp: 0, due: 1, entries: [] };
const checked = { xp: 10, due: 1, entries: [{ ...yes, habitId: "a" }] };
const on = (p: Progress, id: string) => p.milestones.find((m) => m.id === id)?.reachedOn;
const goal = (o: Partial<Goal> = {}): Goal => ({ id: "g", habitId: "a", title: "Goal", target: 3, byAmount: false, effort: 3, start: d(0), end: null, ...o });

test("XP is full when done, partial below target and lighter for tiny", () => {
  assert.equal(xp(0), 0);
  assert.equal(xp(20), 10);
  assert.equal(xp(500), 10);
  assert.equal(xp(10), 5);
  assert.equal(xp(1), 1);
  assert.equal(xp(0, true), 5);
  assert.equal(xp(14, true), 7);
  assert.equal(xpFor({ type: "COUNT", target: 100 }, { value: 99, tiny: false, completed: false }), 9);
});

test("levels grow gradually", () => {
  assert.deepEqual(levelFor(0), { level: 1, into: 0, size: 50 });
  assert.deepEqual(levelFor(50), { level: 2, into: 0, size: 75 });
  assert.deepEqual(levelFor(130), { level: 3, into: 5, size: 100 });
});

test("today's check-in unlocks achievements and undoing takes them back", () => {
  const base = progressBase([hist(upTo(6))], d(6));
  const before = progressWithToday(base, idle);
  assert.deepEqual(["first", "streak7", "perfect7"].map((id) => on(before, id)), [d(0), null, null]);
  const after = progressWithToday(base, checked);
  assert.deepEqual(["first", "streak7", "perfect7"].map((id) => on(after, id)), [d(0), d(6), d(6)]);
});

test("achievements remember when they were first reached", () => {
  const p = progressWithToday(progressBase([hist(upTo(35))], d(50)), idle);
  assert.deepEqual(["first", "streak7", "perfect7", "streak30", "habit30", "comeback"].map((id) => on(p, id)), [d(0), d(6), d(6), d(29), d(29), null]);
  assert.equal(on(progressWithToday(progressBase([hist(upTo(35))], d(50)), checked), "comeback"), d(50));
  assert.equal(on(progressWithToday(progressBase([hist([0, 4])], d(6)), idle), "comeback"), d(4));
});

test("the same history gives the same totals today and tomorrow", () => {
  const goals = [goal({ target: 5, effort: 5 })];
  const live = progressWithToday(progressBase([hist(upTo(4))], d(4), goals), checked);
  const later = progressWithToday(progressBase([hist(upTo(5))], d(5), goals), idle);
  assert.equal(live.xp, later.xp);
  assert.equal(live.steps, later.steps);
  assert.deepEqual(live.milestones.map((m) => m.reachedOn), later.milestones.map((m) => m.reachedOn));
});

test("XP from a habit archived today still counts", () => {
  const p = progressWithToday(progressBase([hist([0], daily, true)], d(0)), { xp: 0, due: 0, entries: [] });
  assert.equal(p.todayXp, 10);
  assert.equal(p.steps, 1);
  assert.equal(p.plants.length, 0);
  assert.equal(p.milestones[0].reachedOn, d(0));
});

test("quests follow the schedule at the start of the week", () => {
  const a = hist([]);
  const late = hist([], [{ start: d(2), schedule: "DAILY", weeklyTarget: null }], false, "b");
  assert.deepEqual(questsFor(d(0), [a, late]), questsFor(d(0), [a]));
  assert.equal(questsFor(d(7), [a, late]).length, 3);
  assert.equal(questsFor(d(0), [late])[0].target, 3);
  assert.deepEqual(questsFor(d(-7), [a]), []);
  for (let w = 0; w < 12; w++) {
    const quests = questsFor(d(w * 7), [a, hist([], [{ start: d(0), schedule: "WEEKLY_COUNT", weeklyTarget: 2 }], false, "c")]);
    assert.equal(new Set(quests.map((q) => q.kind)).size, 3);
  }
});

test("finishing a quest pays once", () => {
  const base = progressBase([hist(upTo(4))], d(4));
  assert.equal(base.quests[0].target, 5);
  const p = progressWithToday(base, checked);
  const finished = p.quests.filter((q, i) => q.done && base.quests[i].before < q.target).length;
  assert.ok(finished >= 1);
  assert.equal(p.todayXp, 10 + finished * QUEST_REWARD.xp);
  const all = p.quests.filter((q) => q.done).length;
  assert.equal(p.steps, 5 + all * QUEST_REWARD.steps);
});

test("goals count only inside their window and pay when reached", () => {
  const h = hist(upTo(6));
  const p = progressWithToday(progressBase([h], d(6), [goal({ start: d(2), target: 5, effort: 5 }), goal({ id: "x", end: d(1) })]), idle);
  assert.deepEqual(p.goals.map((g) => [g.status, g.progress]), [["active", 4], ["ended", 2]]);
  const after = progressWithToday(progressBase([h], d(6), [goal({ start: d(2), target: 5, effort: 5 })]), checked);
  assert.equal(after.goals[0].status, "reached");
  assert.equal(on(after, "goal1"), d(6));
  assert.ok(after.unlocked.includes("medal"));
  assert.deepEqual(goalReward({ effort: 5 }), { xp: 25, steps: 2 });

  const amount = { ...hist([]), entries: [{ date: d(0), value: 12, tiny: false, completed: false, xp: 6 }] };
  const g = progressWithToday(progressBase([amount], d(1), [goal({ byAmount: true, target: 60 })]), idle).goals[0];
  assert.equal(g.progress, 12);
});

test("the journey always has a next stop", () => {
  for (let i = 0; i < REGIONS.length - 1; i++) {
    const marks = [REGIONS[i].at, ...stopsIn(i).map((s) => s.at), REGIONS[i + 1].at];
    marks.slice(1).forEach((m, j) => assert.ok(m > marks[j]));
  }
  assert.equal(journeyAt(0).next.name, "Bakery");
  assert.equal(journeyAt(9).next.name, "Meadow");
  assert.equal(journeyAt(10).region.id, "meadow");
  assert.equal(journeyAt(1260).next.at, 1300);
  assert.equal(formAt(6).stage.name, "Explorer");
  assert.equal(growthAt(0).stage.name, "Seed");
  assert.equal(growthAt(500).next, null);
});

test("locked or unknown choices fall back to defaults", () => {
  assert.deepEqual(toPrefs({ companion: "dragon", sky: 4 }), DEFAULT_PREFS);
  const p = progressWithToday(progressBase([], d(0), [], { ...DEFAULT_PREFS, accessory: "crown", sky: "night" }), idle);
  assert.deepEqual(p.prefs, DEFAULT_PREFS);
});

test("weekly habits stop being due once the week's target is met", () => {
  const tally = tallyDays([hist([1, 2], [{ start: d(0), schedule: "WEEKLY_COUNT", weeklyTarget: 2 }])], d(7));
  assert.deepEqual(tally.get(d(0)), { done: 0, due: 1 });
  assert.deepEqual(tally.get(d(2)), { done: 1, due: 1 });
  assert.equal(tally.has(d(3)), false);
  assert.deepEqual(tally.get(d(7)), { done: 0, due: 1 });
});

test("history covers 90 days and keeps misses from before a unit switch", () => {
  const periods: Period[] = [...daily, { start: d(5), schedule: "WEEKLY_COUNT", weeklyTarget: 2 }];
  const days = dayHistory(periods, new Set([d(0)]), d(10), "WEEKLY_COUNT", 90);
  assert.equal(days.length, 90);
  assert.equal(days.at(-1)?.date, d(10));
  const at = (n: number) => days.find((x) => x.date === d(n))?.status;
  assert.deepEqual([-1, 0, 1, 2, 6].map(at), ["off", "done", "held", "missed", "off"]);
  assert.equal(overallHistory([hist([0])], d(10)).length, 90);
});
