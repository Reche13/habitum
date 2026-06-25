"use client";

import Link from "next/link";
import { useActionState } from "react";
import { requestPasswordReset } from "@/lib/auth/actions";
import { routes } from "@/lib/routes";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState(
    requestPasswordReset,
    undefined,
  );

  if (state?.success) {
    return (
      <div className="flex flex-col gap-6">
        <Alert>
          <AlertTitle>Check your inbox</AlertTitle>
          <AlertDescription>{state.success}</AlertDescription>
        </Alert>
        <p className="text-sm text-muted-foreground">
          Remembered it?{" "}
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
        <Field data-invalid={Boolean(state?.fieldErrors?.email) || undefined}>
          <FieldLabel htmlFor="email">Email</FieldLabel>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            className="h-11"
            aria-invalid={Boolean(state?.fieldErrors?.email) || undefined}
            required
          />
          <FieldError>{state?.fieldErrors?.email?.[0]}</FieldError>
        </Field>
      </FieldGroup>

      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending ? <Spinner data-icon="inline-start" /> : null}
        {pending ? "Sending link" : "Send reset link"}
      </Button>

      <p className="text-sm text-muted-foreground">
        Back to{" "}
        <Link
          href={routes.login}
          className="font-medium text-foreground underline underline-offset-4"
        >
          sign in
        </Link>
      </p>
    </form>
  );
}
