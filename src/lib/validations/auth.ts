import { z } from "zod";

const email = z.email({ error: "Enter a valid email." }).trim();

const password = z
  .string()
  .min(8, { error: "Use at least 8 characters." });

export const signInSchema = z.object({
  email,
  password: z.string().min(1, { error: "Enter your password." }),
});

export const signUpSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, { error: "Enter the name you want to see in the app." })
    .max(60, { error: "Keep the name under 60 characters." }),
  email,
  password,
});

export const forgotPasswordSchema = z.object({
  email,
});

export const resetPasswordSchema = z
  .object({
    password,
    confirmPassword: z.string().min(1, { error: "Confirm the new password." }),
  })
  .refine((value) => value.password === value.confirmPassword, {
    error: "Those passwords do not match.",
    path: ["confirmPassword"],
  });

export type AuthFormState = {
  error?: string;
  success?: string;
  email?: string;
  values?: {
    name?: string;
    email?: string;
  };
  fieldErrors?: Record<string, string[] | undefined>;
};
