import { z } from "zod";
import { ACCESSORIES, COMPANIONS, MAX_COMPANION_NAME, MAX_GOAL_TARGET, SKIES } from "@/lib/habits/world";

const targetError = { error: `Enter a whole number up to ${MAX_GOAL_TARGET.toLocaleString("en-US")}.` };

export const createGoalSchema = z.object({
  habitId: z.uuid({ error: "Pick a habit." }),
  title: z.string().trim().max(60, { error: "Keep the name under 60 characters." }),
  target: z.int(targetError).min(1, targetError).max(MAX_GOAL_TARGET, targetError),
  byAmount: z.boolean(),
  end: z.iso.date({ error: "Pick a valid date." }).nullable(),
});
export type CreateGoalInput = z.input<typeof createGoalSchema>;
export type NewGoal = z.output<typeof createGoalSchema>;

export const prefsSchema = z.object({
  companion: z.enum(COMPANIONS.map((c) => c.id)),
  name: z.string().trim().max(MAX_COMPANION_NAME, { error: `Keep the name under ${MAX_COMPANION_NAME} characters.` }),
  accessory: z.enum(ACCESSORIES.map((a) => a.id)).nullable(),
  sky: z.enum(SKIES.map((s) => s.id)),
});
