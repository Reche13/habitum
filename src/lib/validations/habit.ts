import { z } from "zod";
import { HABIT_ICONS, MAX_COUNT, MAX_TARGET, TONES } from "@/lib/habits/model";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, { error: `Keep this under ${max} characters.` })
    .transform((value) => value || null);

export const checkInSchema = z.object({
  habitId: z.uuid(),
  date: z.iso.date(),
  value: z.int().min(0).max(MAX_COUNT),
  tiny: z.boolean(),
});

export const createHabitSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, { error: "Give your habit a name." })
      .max(60, { error: "Keep the name under 60 characters." }),
    type: z.enum(["BOOLEAN", "COUNT"]),
    target: z.number().nullable(),
    unit: optionalText(20),
    schedule: z.enum(["DAILY", "WEEKDAYS", "WEEKLY_COUNT"]),
    weeklyTarget: z.number().nullable(),
    cue: optionalText(60),
    tinyVersion: optionalText(60),
    tone: z.enum(TONES),
    icon: z.enum(HABIT_ICONS),
  })
  .superRefine((habit, ctx) => {
    const inRange = (n: number | null, max: number) => n !== null && Number.isInteger(n) && n >= 1 && n <= max;
    if (habit.type === "COUNT" && !inRange(habit.target, MAX_TARGET)) {
      ctx.addIssue({ code: "custom", path: ["target"], message: `Enter a whole number from 1 to ${MAX_TARGET}.` });
    }
    if (habit.schedule === "WEEKLY_COUNT" && !inRange(habit.weeklyTarget, 6)) {
      ctx.addIssue({ code: "custom", path: ["weeklyTarget"], message: "Pick between 1 and 6 days." });
    }
  })
  .transform((habit) => ({
    ...habit,
    target: habit.type === "COUNT" ? habit.target : null,
    unit: habit.type === "COUNT" ? habit.unit : null,
    weeklyTarget: habit.schedule === "WEEKLY_COUNT" ? habit.weeklyTarget : null,
  }));

export type CreateHabitInput = z.input<typeof createHabitSchema>;
export type NewHabit = z.output<typeof createHabitSchema>;
