import Link from "next/link";
import { AuthShell } from "@/components/auth/auth-shell";
import { buttonVariants } from "@/components/ui/button";
import { routes } from "@/lib/routes";

export const metadata = {
  title: "Link expired · Habitum",
};

export default function AuthErrorPage() {
  return (
    <AuthShell
      title="That link did not work."
      description="It may have expired. Request a new one, or sign in if you already confirmed."
    >
      <div className="flex flex-col gap-3">
        <Link href={routes.login} className={buttonVariants({ size: "lg" })}>
          Sign in
        </Link>
        <Link
          href={routes.forgotPassword}
          className={buttonVariants({ size: "lg", variant: "outline" })}
        >
          Send a new reset link
        </Link>
      </div>
    </AuthShell>
  );
}
