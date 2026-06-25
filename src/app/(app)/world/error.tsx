"use client";

import { AppShell } from "@/components/app-shell";
import { LoadError } from "@/components/habits/page-states";
import { routes } from "@/lib/routes";

export default function Error({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <AppShell title="Your world" description="Every check-in moves your companion along and helps your garden grow." current={routes.world}>
      <LoadError title="Couldn't load your world" onRetry={() => retry()} />
    </AppShell>
  );
}
