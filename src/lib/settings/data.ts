import "server-only";
import { createClient } from "@supabase/supabase-js";
import { isValidTimezone, localDateIn } from "@/lib/habits/model";
import { prisma } from "@/lib/prisma";
import { canonicalZone, zoneOptions } from "@/lib/settings/timezones";
import { getSupabasePublicEnv } from "@/lib/supabase/env";

type Profile = { id: string; email: string | null; name: string | null };

const adminKey = () => process.env.SUPABASE_SECRET_KEY || null;

export async function getSettings(profile: Profile, now = new Date()) {
  const user =
    (await prisma.user.findUnique({ where: { id: profile.id } })) ??
    (await prisma.user.upsert({ where: { id: profile.id }, update: {}, create: profile }));
  const timezone = user.timezone && isValidTimezone(user.timezone) ? canonicalZone(user.timezone) : null;
  return {
    name: user.name ?? "",
    email: user.email ?? profile.email,
    timezone,
    today: timezone ? localDateIn(timezone, now) : null,
    zones: zoneOptions(timezone, now),
    canDelete: adminKey() !== null,
  };
}

export async function storeProfile(userId: string, data: { name: string; timezone: string }) {
  const { count } = await prisma.user.updateMany({ where: { id: userId }, data });
  return count > 0;
}

/** Removes the sign-in and all app data. If the sign-in can't be removed, the data stays. */
export async function removeAccount(userId: string) {
  const key = adminKey();
  if (!key) throw new Error("SUPABASE_SECRET_KEY is not set");
  const admin = createClient(getSupabasePublicEnv().url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  await prisma.$transaction(
    async (tx) => {
      await tx.user.deleteMany({ where: { id: userId } });
      const { error } = await admin.auth.admin.deleteUser(userId);
      if (error && error.status !== 404) throw new Error(`Auth deletion failed (${error.status ?? "unknown"})`);
    },
    { maxWait: 10_000, timeout: 20_000 },
  );
}
