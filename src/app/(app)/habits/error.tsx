"use client";

import { AppShell } from "@/components/app-shell";
import { LoadError } from "@/components/habits/page-states";
import { routes } from "@/lib/routes";

export default function Error({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <AppShell narrow title="Habit" description="History and stats for a single habit." current={routes.progress}>
      <LoadError title="Couldn't load this habit" onRetry={() => retry()} />
    </AppShell>
  );
}
