import { FootprintsIcon, ZapIcon } from "lucide-react";
import { plural, type Reward } from "@/lib/habits/world";
import { cn } from "@/lib/utils";

export function RewardLabel({ reward, className }: { reward: Reward; className?: string }) {
  return (
    <span className={cn("inline-flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-muted-foreground tabular-nums", className)}>
      <span className="inline-flex items-center gap-1">
        <ZapIcon aria-hidden className="size-3.5 fill-sun text-sun" />+{reward.xp} XP
      </span>
      <span className="inline-flex items-center gap-1">
        <FootprintsIcon aria-hidden className="size-3.5" />+{plural(reward.steps, "step")}
      </span>
    </span>
  );
}
