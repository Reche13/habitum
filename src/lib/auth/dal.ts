import "server-only";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function getClaims() {
  // Supabase reads the current time to validate the session.
  await io();
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();

  if (error || !data?.claims) {
    return null;
  }

  return data.claims;
}

export async function requireProfile() {
  const claims = await requireClaims();
  const name = claims.user_metadata?.name;
  return {
    id: claims.sub,
    email: typeof claims.email === "string" ? claims.email : null,
    name: typeof name === "string" ? name : null,
  };
}

export async function requireClaims() {
  const claims = await getClaims();

  if (!claims) {
    redirect("/login");
  }

  return claims;
}
