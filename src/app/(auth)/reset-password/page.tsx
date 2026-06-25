import { AuthShell } from "@/components/auth/auth-shell";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";

export const metadata = {
  title: "Choose a new password · Habitum",
};

export default function ResetPasswordPage() {
  return (
    <AuthShell
      title="Choose a new password."
      description="Use at least 8 characters. Then you can get back to today."
    >
      <ResetPasswordForm />
    </AuthShell>
  );
}
