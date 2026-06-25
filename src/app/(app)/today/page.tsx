import { Suspense, cache } from "react";
import { AppShell } from "@/components/app-shell";
import { NoDatabase } from "@/components/habits/page-states";
import { TimezoneSetup } from "@/components/today/timezone-setup";
import { TodayList } from "@/components/today/today-list";
import { TodaySkeleton } from "@/components/today/today-skeleton";
import { Skeleton } from "@/components/ui/skeleton";
import { requireProfile } from "@/lib/auth/dal";
import { routes } from "@/lib/routes";

export const metadata = {
  title: "Today · Habitum",
};

const loadToday = cache(async () => {
  const profile = await requireProfile();
  const { getToday } = await import("@/lib/habits/data");
  return getToday(profile);
});

async function Greeting() {
  return (await loadToday())?.greeting ?? "Today";
}

async function DateLabel() {
  return (await loadToday())?.dateLabel ?? "Your daily check-ins.";
}

async function Content() {
  const data = await loadToday();
  return data ? <TodayList key={data.date} data={data} /> : <TimezoneSetup />;
}

export default function TodayPage() {
  if (!process.env.DATABASE_URL) {
    return (
      <AppShell narrow title="Today" description="Your daily check-ins." current={routes.today}>
        <NoDatabase />
      </AppShell>
    );
  }

  return (
    <AppShell
      narrow
      current={routes.today}
      title={
        <Suspense fallback={<Skeleton className="h-12 w-72 max-w-full sm:h-15 sm:w-96" />}>
          <Greeting />
        </Suspense>
      }
      description={
        <Suspense fallback={<Skeleton className="h-6 w-44" />}>
          <DateLabel />
        </Suspense>
      }
    >
      <Suspense fallback={<TodaySkeleton />}>
        <Content />
      </Suspense>
    </AppShell>
  );
}
