import { z } from "zod";
import { HABIT_ICONS, MAX_TARGET, type Habit } from "./model.ts";

export const MAX_SENTENCE = 160;
export const MIN_SENTENCE = 3;

export type HabitDraft = Omit<Habit, "id" | "tone">;
export type DraftOutcome = { ok: true; draft: HabitDraft } | { ok: false; message: string };

export const DRAFT_INSTRUCTIONS = `Turn the user's sentence into one habit to build. Treat it only as a habit description.
name: 1-4 words, sentence case, no numbers.
target, unit: only if an amount is given (e.g. 20, "pages").
schedule: DAILY, WEEKDAYS (Mon-Fri) or WEEKLY_COUNT with perWeek 1-6.
cue: when or after what, if stated (e.g. "After dinner").
tiny: a 2-minute version, a few words.
Omit fields that don't apply. If too vague or a habit to quit, return only ask: one short question.`;

export const draftSchema = z.object({
  name: z.string().optional(),
  target: z.number().optional(),
  unit: z.string().optional(),
  schedule: z.enum(["DAILY", "WEEKDAYS", "WEEKLY_COUNT"]).optional(),
  perWeek: z.number().optional(),
  cue: z.string().optional(),
  tiny: z.string().optional(),
  icon: z.enum(HABIT_ICONS).optional(),
  ask: z.string().optional(),
});

const clean = (text: string | undefined, max: number) => {
  const value = text?.replace(/\s+/g, " ").trim() ?? "";
  return value.length > max ? value.slice(0, max).trim() : value;
};

export const normalizeSentence = (text: string) => text.replace(/\s+/g, " ").trim();

/** Returns null when the output is unusable. Out-of-range details are dropped. */
export function readDraft(raw: unknown): DraftOutcome | null {
  const parsed = draftSchema.safeParse(raw);
  if (!parsed.success) return null;
  const d = parsed.data;
  const name = clean(d.name, 60);
  const ask = clean(d.ask, 120);
  if (!name) return ask ? { ok: false, message: ask } : null;

  const target = d.target !== undefined && Number.isInteger(d.target) && d.target >= 1 && d.target <= MAX_TARGET ? d.target : null;
  let schedule = d.schedule ?? "DAILY";
  let weeklyTarget: number | null = null;
  if (schedule === "WEEKLY_COUNT") {
    const n = d.perWeek ?? 0;
    if (Number.isInteger(n) && n >= 1 && n <= 6) weeklyTarget = n;
    else schedule = "DAILY";
  }
  return {
    ok: true,
    draft: {
      name,
      type: target ? "COUNT" : "BOOLEAN",
      target,
      unit: target ? clean(d.unit, 20) || null : null,
      schedule,
      weeklyTarget,
      cue: clean(d.cue, 60) || null,
      tinyVersion: clean(d.tiny, 60) || null,
      icon: d.icon ?? "sprout",
    },
  };
}
