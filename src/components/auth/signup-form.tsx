"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signUp } from "@/lib/auth/actions";
import { routes } from "@/lib/routes";
import { PasswordField } from "@/components/auth/password-field";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";

export function SignupForm() {
  const [state, action, pending] = useActionState(signUp, undefined);

  if (state?.success) {
    return (
      <div className="flex flex-col gap-6">
        <Alert>
          <AlertTitle>Check your inbox</AlertTitle>
          <AlertDescription>
            We sent a confirmation link to {state.email}. Open it to finish
            creating the account.
          </AlertDescription>
        </Alert>
        <p className="text-sm text-muted-foreground">
          Already confirmed?{" "}
          <Link
            href={routes.login}
            className="font-medium text-foreground underline underline-offset-4"
          >
            Sign in
          </Link>
        </p>
      </div>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-6">
      {state?.error ? (
        <Alert variant="destructive">
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      ) : null}

      <FieldGroup>
        <Field data-invalid={Boolean(state?.fieldErrors?.name) || undefined}>
          <FieldLabel htmlFor="name">Name</FieldLabel>
          <Input
            id="name"
            name="name"
            autoComplete="name"
            placeholder="What should we call you?"
            defaultValue={state?.values?.name}
            className="h-11"
            aria-invalid={Boolean(state?.fieldErrors?.name) || undefined}
            required
          />
          <FieldError>{state?.fieldErrors?.name?.[0]}</FieldError>
        </Field>

        <Field data-invalid={Boolean(state?.fieldErrors?.email) || undefined}>
          <FieldLabel htmlFor="email">Email</FieldLabel>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            defaultValue={state?.values?.email}
            className="h-11"
            aria-invalid={Boolean(state?.fieldErrors?.email) || undefined}
            required
          />
          <FieldError>{state?.fieldErrors?.email?.[0]}</FieldError>
        </Field>

        <Field data-invalid={Boolean(state?.fieldErrors?.password) || undefined}>
          <FieldLabel htmlFor="password">Password</FieldLabel>
          <PasswordField
            id="password"
            name="password"
            autoComplete="new-password"
            invalid={Boolean(state?.fieldErrors?.password)}
          />
          <FieldDescription>At least 8 characters.</FieldDescription>
          <FieldError>{state?.fieldErrors?.password?.[0]}</FieldError>
        </Field>
      </FieldGroup>

      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending ? <Spinner data-icon="inline-start" /> : null}
        {pending ? "Creating account" : "Create account"}
      </Button>

      <p className="text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link
          href={routes.login}
          className="font-medium text-foreground underline underline-offset-4"
        >
          Sign in
        </Link>
      </p>
    </form>
  );
}
