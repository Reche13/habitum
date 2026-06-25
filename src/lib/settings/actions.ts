"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getClaims } from "@/lib/auth/dal";
import { routes } from "@/lib/routes";
import { removeAccount, storeProfile } from "@/lib/settings/data";
import { createClient } from "@/lib/supabase/server";
import { DELETE_CONFIRMATION, profileSchema, type ProfileInput } from "@/lib/validations/settings";

export type SettingsResult = { ok: true } | { ok: false; error?: string; fieldErrors?: Record<string, string[] | undefined> };

const SIGNED_OUT = "You've been signed out. Sign in again to keep going.";

export async function saveProfile(input: ProfileInput): Promise<SettingsResult> {
  const claims = await getClaims();
  if (!claims) return { ok: false, error: SIGNED_OUT };
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) return { ok: false, fieldErrors: parsed.error.flatten().fieldErrors };
  try {
    if (!(await storeProfile(claims.sub, parsed.data))) return { ok: false, error: "Couldn't find your account. Reload and try again." };
  } catch (error) {
    console.error("saveProfile failed", error);
    return { ok: false, error: "Couldn't save your settings. Try again." };
  }
  revalidatePath(routes.today);
  revalidatePath(routes.progress);
  revalidatePath(routes.world);
  revalidatePath(routes.settings);
  revalidatePath("/(app)/habits/[habitId]", "page");
  return { ok: true };
}

export async function deleteAccount(confirmation: string): Promise<SettingsResult> {
  const claims = await getClaims();
  if (!claims) return { ok: false, error: SIGNED_OUT };
  if (typeof confirmation !== "string" || confirmation.trim().toLowerCase() !== DELETE_CONFIRMATION) {
    return { ok: false, error: `Type "${DELETE_CONFIRMATION}" to confirm.` };
  }
  const supabase = await createClient();
  try {
    // Ask the auth server directly, since a token can outlive a revoked session.
    const { data, error } = await supabase.auth.getUser();
    if (error || data.user?.id !== claims.sub) return { ok: false, error: SIGNED_OUT };
    await removeAccount(claims.sub);
  } catch (error) {
    console.error("deleteAccount failed", error instanceof Error ? error.message : "unknown");
    return { ok: false, error: "Couldn't delete your account. Try again." };
  }
  await supabase.auth.signOut({ scope: "local" }).catch(() => undefined);
  redirect(routes.home);
}
