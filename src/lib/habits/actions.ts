"use server";

import { revalidatePath } from "next/cache";
import { getClaims } from "@/lib/auth/dal";
import { z } from "zod";
import { deleteGoal, editHabit, initTimezone, insertGoal, insertHabit, saveCheckIn, setArchived, storePrefs, type ChangeResult, type GoalResult } from "@/lib/habits/data";
import type { WorldPrefs } from "@/lib/habits/world";
import { createGoalSchema, prefsSchema, type CreateGoalInput } from "@/lib/validations/world";
import { MAX_ACTIVE_HABITS, isValidTimezone, type CheckInInput, type CheckInState } from "@/lib/habits/model";
import { routes } from "@/lib/routes";
import { checkInSchema, createHabitSchema, type CreateHabitInput } from "@/lib/validations/habit";

export type CheckInResult =
  | { ok: true; checkIn: CheckInState }
  | { ok: false; error: string; refresh?: boolean };

export type CreateHabitResult =
  | { ok: true }
  | { ok: false; error?: string; fieldErrors?: Record<string, string[] | undefined> };

const SIGNED_OUT = "You've been signed out. Sign in again to keep going.";

function refreshHabits() {
  revalidatePath(routes.today);
  revalidatePath(routes.progress);
  revalidatePath(routes.world);
  revalidatePath("/(app)/habits/[habitId]", "page");
}

export type ChangeHabitResult = { ok: true } | { ok: false; error: string };

const LIMIT = `You can have up to ${MAX_ACTIVE_HABITS} habits at a time. Archive one first.`;
const MISSING = "That habit isn't available anymore.";

async function change(run: () => Promise<ChangeResult>, failure: string): Promise<ChangeHabitResult> {
  try {
    const result = await run();
    refreshHabits();
    if (result === "ok") return { ok: true };
    return { ok: false, error: result === "limit" ? LIMIT : MISSING };
  } catch (error) {
    console.error(failure, error);
    return { ok: false, error: `${failure} Try again.` };
  }
}

export async function updateHabit(habitId: string, input: CreateHabitInput): Promise<CreateHabitResult> {
  const claims = await getClaims();
  if (!claims) return { ok: false, error: SIGNED_OUT };
  if (!z.uuid().safeParse(habitId).success) return { ok: false, error: MISSING };

  const parsed = createHabitSchema.safeParse(input);
  if (!parsed.success) return { ok: false, fieldErrors: parsed.error.flatten().fieldErrors };
  return change(() => editHabit(claims.sub, habitId, parsed.data), "Couldn't save your changes.");
}

export async function archiveHabit(habitId: string, archived: boolean): Promise<ChangeHabitResult> {
  const claims = await getClaims();
  if (!claims) return { ok: false, error: SIGNED_OUT };
  if (!z.uuid().safeParse(habitId).success || typeof archived !== "boolean") return { ok: false, error: MISSING };
  return change(
    () => setArchived(claims.sub, habitId, archived),
    archived ? "Couldn't archive that habit." : "Couldn't restore that habit.",
  );
}

export async function setCheckIn(
  input: CheckInInput & { habitId: string; date: string },
): Promise<CheckInResult> {
  const claims = await getClaims();
  if (!claims) return { ok: false, error: SIGNED_OUT };

  const parsed = checkInSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "That check-in didn't look right. Try again." };

  try {
    const result = await saveCheckIn(claims.sub, parsed.data);
    refreshHabits();
    if (result.ok) return result;
    return {
      ok: false,
      refresh: true,
      error:
        result.reason === "stale"
          ? "Your day has moved on, so we refreshed the list."
          : "That habit isn't available anymore.",
    };
  } catch (error) {
    console.error("setCheckIn failed", error);
    return { ok: false, error: "Couldn't save that check-in. Try again." };
  }
}

export async function createHabit(input: CreateHabitInput): Promise<CreateHabitResult> {
  const claims = await getClaims();
  if (!claims) return { ok: false, error: SIGNED_OUT };

  const parsed = createHabitSchema.safeParse(input);
  if (!parsed.success) return { ok: false, fieldErrors: parsed.error.flatten().fieldErrors };

  try {
    if (!(await insertHabit(claims.sub, parsed.data))) {
      return { ok: false, error: LIMIT };
    }
    refreshHabits();
    return { ok: true };
  } catch (error) {
    console.error("createHabit failed", error);
    return { ok: false, error: "Couldn't add that habit. Try again." };
  }
}

async function changeWorld(run: () => Promise<GoalResult>, failure: string): Promise<CreateHabitResult> {
  try {
    const result = await run();
    refreshHabits();
    if (result.ok) return { ok: true };
    return result.field ? { ok: false, fieldErrors: { [result.field]: [result.error] } } : { ok: false, error: result.error };
  } catch (error) {
    console.error(failure, error);
    return { ok: false, error: `${failure} Try again.` };
  }
}

export async function createGoal(input: CreateGoalInput): Promise<CreateHabitResult> {
  const claims = await getClaims();
  if (!claims) return { ok: false, error: SIGNED_OUT };
  const parsed = createGoalSchema.safeParse(input);
  if (!parsed.success) return { ok: false, fieldErrors: parsed.error.flatten().fieldErrors };
  return changeWorld(() => insertGoal(claims.sub, parsed.data), "Couldn't add that goal.");
}

export async function removeGoal(goalId: string): Promise<CreateHabitResult> {
  const claims = await getClaims();
  if (!claims) return { ok: false, error: SIGNED_OUT };
  if (!z.uuid().safeParse(goalId).success) return { ok: false, error: "That goal isn't available anymore." };
  return changeWorld(() => deleteGoal(claims.sub, goalId), "Couldn't remove that goal.");
}

export async function saveWorld(prefs: WorldPrefs): Promise<CreateHabitResult> {
  const claims = await getClaims();
  if (!claims) return { ok: false, error: SIGNED_OUT };
  const parsed = prefsSchema.safeParse(prefs);
  if (!parsed.success) return { ok: false, fieldErrors: parsed.error.flatten().fieldErrors };
  return changeWorld(() => storePrefs(claims.sub, parsed.data), "Couldn't save your companion.");
}

export async function saveInitialTimezone(timezone: string): Promise<boolean> {
  const claims = await getClaims();
  if (!claims || typeof timezone !== "string") return false;
  try {
    await initTimezone(claims.sub, isValidTimezone(timezone) ? timezone : "UTC");
    refreshHabits();
    return true;
  } catch (error) {
    console.error("saveInitialTimezone failed", error);
    return false;
  }
}
