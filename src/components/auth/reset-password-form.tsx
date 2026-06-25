"use client";

import { useActionState } from "react";
import { updatePassword } from "@/lib/auth/actions";
import { PasswordField } from "@/components/auth/password-field";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";

export function ResetPasswordForm() {
  const [state, action, pending] = useActionState(updatePassword, undefined);

  return (
    <form action={action} className="flex flex-col gap-6">
      {state?.error ? (
        <Alert variant="destructive">
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      ) : null}

      <FieldGroup>
        <Field data-invalid={Boolean(state?.fieldErrors?.password) || undefined}>
          <FieldLabel htmlFor="password">New password</FieldLabel>
          <PasswordField
            id="password"
            name="password"
            autoComplete="new-password"
            invalid={Boolean(state?.fieldErrors?.password)}
          />
          <FieldError>{state?.fieldErrors?.password?.[0]}</FieldError>
        </Field>

        <Field
          data-invalid={Boolean(state?.fieldErrors?.confirmPassword) || undefined}
        >
          <FieldLabel htmlFor="confirmPassword">Confirm password</FieldLabel>
          <PasswordField
            id="confirmPassword"
            name="confirmPassword"
            autoComplete="new-password"
            invalid={Boolean(state?.fieldErrors?.confirmPassword)}
          />
          <FieldError>{state?.fieldErrors?.confirmPassword?.[0]}</FieldError>
        </Field>
      </FieldGroup>

      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending ? <Spinner data-icon="inline-start" /> : null}
        {pending ? "Saving password" : "Save password"}
      </Button>
    </form>
  );
}
