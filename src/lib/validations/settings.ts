import { z } from "zod";
import { isValidTimezone } from "@/lib/habits/model";
import { signUpSchema } from "@/lib/validations/auth";

export const DELETE_CONFIRMATION = "delete";

export const profileSchema = z.object({
  name: signUpSchema.shape.name,
  timezone: z.string().refine(isValidTimezone, { error: "Pick a timezone from the list." }),
});
export type ProfileInput = z.input<typeof profileSchema>;
