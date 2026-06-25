"use client";

import { AppShell } from "@/components/app-shell";
import { LoadError } from "@/components/habits/page-states";
import { routes } from "@/lib/routes";

export default function Error({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <AppShell narrow title="Settings" description="Your name, timezone and account." current={routes.settings}>
      <LoadError title="Couldn't load your settings" onRetry={() => retry()} />
    </AppShell>
  );
}
