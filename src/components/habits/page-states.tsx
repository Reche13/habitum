import { CloudOffIcon, DatabaseIcon } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export function NoDatabase() {
  return (
    <EmptyState
      icon={DatabaseIcon}
      title="Habits aren't available yet"
      text={
        process.env.NODE_ENV === "development"
          ? "Set DATABASE_URL and DIRECT_URL in .env, run npm run db:deploy, then restart the dev server."
          : "Check back in a little while."
      }
    />
  );
}

export function LoadError({ title, onRetry }: { title: string; onRetry: () => void }) {
  return (
    <EmptyState icon={CloudOffIcon} title={title} text="Something went wrong on our side. Give it another try.">
      <Button onClick={onRetry}>Try again</Button>
    </EmptyState>
  );
}

export function HabitListSkeleton() {
  return (
    <div role="status" aria-label="Loading your habits" className="flex flex-col gap-6">
      <Skeleton className="h-24 rounded-[20px]" />
      <div className="flex flex-col gap-2">
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex h-[68px] items-center gap-3 rounded-2xl border bg-card px-3">
            <Skeleton className="size-10 rounded-xl" />
            <div className="flex flex-1 flex-col gap-2">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-3 w-20" />
            </div>
            <Skeleton className="mr-2 h-5 w-10" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function HabitDetailSkeleton() {
  return (
    <div role="status" aria-label="Loading this habit" className="flex flex-col gap-4">
      <Skeleton className="mb-2 h-10 w-48 rounded-full" />
      <Skeleton className="h-72 rounded-[20px]" />
      <Skeleton className="h-32 rounded-[20px]" />
    </div>
  );
}
