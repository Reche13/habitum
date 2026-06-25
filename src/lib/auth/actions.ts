"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { ensureProfile } from "@/lib/auth/profile";
import { safeNextPath } from "@/lib/auth/redirect";
import { createClient } from "@/lib/supabase/server";
import { getSiteUrl } from "@/lib/supabase/env";
import {
  forgotPasswordSchema,
  resetPasswordSchema,
  signInSchema,
  signUpSchema,
  type AuthFormState,
} from "@/lib/validations/auth";

async function getRequestOrigin() {
  const headerStore = await headers();
  return headerStore.get("origin") ?? getSiteUrl();
}

function readString(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function authErrorMessage(message: string) {
  const lower = message.toLowerCase();

  if (lower.includes("invalid") && lower.includes("email")) {
    return "Enter a real email address you can open.";
  }

  if (lower.includes("already registered") || lower.includes("already exists")) {
    return "An account already exists for that email. Sign in instead.";
  }

  if (lower.includes("email not confirmed")) {
    return "Confirm your email first. Check your inbox for the link.";
  }

  if (lower.includes("password")) {
    return "That password does not meet the requirements.";
  }

  return "Something went wrong. Try again.";
}

export async function signIn(
  _state: AuthFormState | undefined,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = signInSchema.safeParse({
    email: readString(formData, "email"),
    password: readString(formData, "password"),
  });

  if (!parsed.success) {
    return {
      values: { email: readString(formData, "email") },
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);

  if (error) {
    if (error.message.toLowerCase().includes("email not confirmed")) {
      return {
        error: "Confirm your email first. Check your inbox for the link.",
        values: { email: parsed.data.email },
      };
    }

    return {
      error: "That email or password did not match.",
      values: { email: parsed.data.email },
    };
  }

  if (data.user) {
    await ensureProfile({
      id: data.user.id,
      email: data.user.email,
      name:
        typeof data.user.user_metadata?.name === "string"
          ? data.user.user_metadata.name
          : null,
    });
  }

  redirect(safeNextPath(readString(formData, "next")));
}

export async function signUp(
  _state: AuthFormState | undefined,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = signUpSchema.safeParse({
    name: readString(formData, "name"),
    email: readString(formData, "email"),
    password: readString(formData, "password"),
  });

  const values = {
    name: readString(formData, "name"),
    email: readString(formData, "email"),
  };

  if (!parsed.success) {
    return {
      values,
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const origin = await getRequestOrigin();
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { name: parsed.data.name },
      emailRedirectTo: `${origin}/auth/callback`,
    },
  });

  if (error) {
    return { error: authErrorMessage(error.message), values };
  }

  if (data.user && data.user.identities?.length === 0) {
    return {
      error: "An account already exists for that email. Sign in instead.",
      values,
    };
  }

  if (data.session && data.user) {
    await ensureProfile({
      id: data.user.id,
      email: data.user.email,
      name: parsed.data.name,
    });
    redirect("/today");
  }

  return {
    success: "Check your inbox for a confirmation link.",
    email: parsed.data.email,
  };
}

export async function requestPasswordReset(
  _state: AuthFormState | undefined,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = forgotPasswordSchema.safeParse({
    email: readString(formData, "email"),
  });

  if (!parsed.success) {
    return { fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const origin = await getRequestOrigin();
  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${origin}/auth/callback?next=/reset-password`,
  });

  return {
    success: "If that email has an account, a reset link is on the way.",
    email: parsed.data.email,
  };
}

export async function updatePassword(
  _state: AuthFormState | undefined,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = resetPasswordSchema.safeParse({
    password: readString(formData, "password"),
    confirmPassword: readString(formData, "confirmPassword"),
  });

  if (!parsed.success) {
    return { fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();

  if (!data?.claims) {
    return { error: "That reset link expired. Request a new one." };
  }

  const { error } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });

  if (error) {
    return { error: "Could not update the password. Try again." };
  }

  redirect("/today");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
