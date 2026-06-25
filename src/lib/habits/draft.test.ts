import assert from "node:assert/strict";
import { test } from "node:test";
import { readDraft } from "./draft.ts";

test("a full draft maps onto the habit form", () => {
  assert.deepEqual(readDraft({ name: " Read ", target: 20, unit: "pages", schedule: "WEEKDAYS", cue: "After dinner", tiny: "Read 2 pages", icon: "book" }), {
    ok: true,
    draft: { name: "Read", type: "COUNT", target: 20, unit: "pages", schedule: "WEEKDAYS", weeklyTarget: null, cue: "After dinner", tinyVersion: "Read 2 pages", icon: "book" },
  });
});

test("out-of-range details fall back to defaults", () => {
  const r = readDraft({ name: "x".repeat(80), target: 5000, unit: "steps", schedule: "WEEKLY_COUNT", perWeek: 9 });
  assert.ok(r?.ok);
  assert.equal(r.draft.name.length, 60);
  assert.deepEqual([r.draft.type, r.draft.unit, r.draft.schedule, r.draft.icon], ["BOOLEAN", null, "DAILY", "sprout"]);
});

test("questions pass through and junk is rejected", () => {
  assert.deepEqual(readDraft({ ask: "What would you like to do?" }), { ok: false, message: "What would you like to do?" });
  assert.equal(readDraft({}), null);
  assert.equal(readDraft({ name: 4 }), null);
  assert.equal(readDraft(null), null);
});
