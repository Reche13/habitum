"use client";

import { AppShell } from "@/components/app-shell";
import { LoadError } from "@/components/habits/page-states";
import { routes } from "@/lib/routes";

export default function Error({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <AppShell narrow title="Progress" description="Streaks and completion rates across all your habits." current={routes.progress}>
      <LoadError title="Couldn't load your progress" onRetry={() => retry()} />
    </AppShell>
  );
}
