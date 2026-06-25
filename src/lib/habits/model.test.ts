import assert from "node:assert/strict";
import { test } from "node:test";
import { deriveCheckIn, isDueOn, localDateIn, stepOf, weekStartOf } from "./model.ts";

const bool = { type: "BOOLEAN", target: null, tinyVersion: "Walk to the corner" } as const;
const count = { type: "COUNT", target: 20, tinyVersion: "2 pages" } as const;

test("yes/no check-ins complete and clear", () => {
  assert.deepEqual(deriveCheckIn(bool, { value: 1, tiny: false }), { value: 1, tiny: false, completed: true });
  assert.deepEqual(deriveCheckIn(bool, { value: 0, tiny: false }), { value: 0, tiny: false, completed: false });
});

test("count check-ins complete at the target", () => {
  assert.equal(deriveCheckIn(count, { value: 19, tiny: false }).completed, false);
  assert.equal(deriveCheckIn(count, { value: 20, tiny: false }).completed, true);
  assert.equal(stepOf(count), 5);
});

test("tiny version completes and keeps partial progress", () => {
  assert.deepEqual(deriveCheckIn(count, { value: 5, tiny: true }), { value: 5, tiny: true, completed: true });
  assert.equal(deriveCheckIn(count, { value: 20, tiny: true }).tiny, false);
  assert.equal(deriveCheckIn({ ...bool, tinyVersion: null }, { value: 0, tiny: true }).completed, false);
});

test("today follows the user's timezone", () => {
  const now = new Date("2026-12-29T20:00:00Z");
  assert.equal(localDateIn("Asia/Kolkata", now), "2026-12-30");
  assert.equal(localDateIn("America/Los_Angeles", now), "2026-12-29");
});

test("schedules decide what is due", () => {
  const weekdays = { schedule: "WEEKDAYS", weeklyTarget: null } as const;
  assert.equal(isDueOn(weekdays, "2027-01-01"), true); // Friday
  assert.equal(isDueOn(weekdays, "2027-01-02"), false); // Saturday
  const weekly = { schedule: "WEEKLY_COUNT", weeklyTarget: 3 } as const;
  assert.equal(isDueOn(weekly, "2027-01-02", 2), true);
  assert.equal(isDueOn(weekly, "2027-01-02", 3), false);
  assert.equal(weekStartOf("2027-01-03"), "2026-12-28");
});
