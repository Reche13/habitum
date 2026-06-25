import { Skeleton } from "@/components/ui/skeleton";

export function TodaySkeleton() {
  return (
    <div role="status" aria-label="Loading today's habits" className="w-full max-w-xl rounded-[24px] bg-panel p-3 ring-1 ring-foreground/6 sm:p-5">
      <Skeleton className="mb-4 h-[60px] rounded-2xl" />
      <div className="flex justify-between px-1 pt-1">
        <Skeleton className="h-7 w-20" />
        <Skeleton className="h-5 w-24" />
      </div>
      <Skeleton className="mx-1 mt-3 h-1.5 rounded-full" />
      <div className="mt-4 flex flex-col gap-2">
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex h-[68px] items-center gap-3 rounded-2xl bg-card px-3 ring-1 ring-foreground/8">
            <Skeleton className="size-10 rounded-xl" />
            <div className="flex flex-1 flex-col gap-2">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-3 w-20" />
            </div>
            <Skeleton className="mr-2 size-7 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  );
}
