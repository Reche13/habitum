"use client";

import { AppShell } from "@/components/app-shell";
import { TodayError } from "@/components/today/timezone-setup";
import { routes } from "@/lib/routes";

export default function Error({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <AppShell narrow title="Today" description="Your daily check-ins." current={routes.today}>
      <TodayError onRetry={() => retry()} />
    </AppShell>
  );
}
