import { Suspense, type ReactNode } from "react";
import { DraftProvider } from "@/components/habits/draft-input";
import { aiEnabled } from "@/lib/ai";
import { requireClaims } from "@/lib/auth/dal";

async function AuthGate({ children }: { children: ReactNode }) {
  await requireClaims();
  return <DraftProvider enabled={aiEnabled()}>{children}</DraftProvider>;
}

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={null}>
      <AuthGate>{children}</AuthGate>
    </Suspense>
  );
}
