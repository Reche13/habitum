"use client";

import { useEffect, useState } from "react";
import { CloudOffIcon } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { TodaySkeleton } from "@/components/today/today-skeleton";
import { Button } from "@/components/ui/button";
import { saveInitialTimezone } from "@/lib/habits/actions";

export function TodayError({ onRetry }: { onRetry: () => void }) {
  return (
    <EmptyState icon={CloudOffIcon} title="Couldn't load today" text="Something went wrong on our side. Give it another try.">
      <Button onClick={onRetry}>Try again</Button>
    </EmptyState>
  );
}

export function TimezoneSetup() {
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    saveInitialTimezone(Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC")
      .catch(() => false)
      .then((ok) => {
        if (active && !ok) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [attempt]);

  if (failed) {
    return (
      <TodayError
        onRetry={() => {
          setFailed(false);
          setAttempt((n) => n + 1);
        }}
      />
    );
  }
  return <TodaySkeleton />;
}
