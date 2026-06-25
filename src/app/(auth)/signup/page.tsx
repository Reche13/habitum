import { AuthShell } from "@/components/auth/auth-shell";
import { SignupForm } from "@/components/auth/signup-form";

export const metadata = {
  title: "Create account · Habitum",
};

export default function SignupPage() {
  return (
    <AuthShell
      title="Start with today."
      description="One account. A few habits. A streak that forgives one miss."
    >
      <SignupForm />
    </AuthShell>
  );
}
