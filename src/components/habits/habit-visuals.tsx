import {
  BookOpenIcon,
  BrainIcon,
  CheckIcon,
  CodeIcon,
  CookingPotIcon,
  DropletIcon,
  DumbbellIcon,
  FootprintsIcon,
  GuitarIcon,
  MoonIcon,
  PenLineIcon,
  PersonStandingIcon,
  PlusIcon,
  SproutIcon,
  type LucideIcon,
} from "lucide-react";
import { goalOf, type Habit, type HabitIcon, type Tone } from "@/lib/habits/model";
import { cn } from "@/lib/utils";

export const tones = {
  leaf: { label: "Green", soft: "bg-leaf/14 text-leaf", solid: "bg-leaf", ring: "border-leaf", light: "bg-leaf/35", mid: "bg-leaf/65", stroke: "stroke-leaf" },
  sky: { label: "Blue", soft: "bg-sky/14 text-sky", solid: "bg-sky", ring: "border-sky", light: "bg-sky/35", mid: "bg-sky/65", stroke: "stroke-sky" },
  sun: { label: "Amber", soft: "bg-sun/16 text-sun", solid: "bg-sun", ring: "border-sun", light: "bg-sun/35", mid: "bg-sun/65", stroke: "stroke-sun" },
  coral: { label: "Coral", soft: "bg-coral/14 text-coral", solid: "bg-coral", ring: "border-coral", light: "bg-coral/35", mid: "bg-coral/65", stroke: "stroke-coral" },
} as const satisfies Record<Tone, Record<string, string>>;

export const habitIcons = {
  sprout: { label: "Sprout", icon: SproutIcon },
  walk: { label: "Walking", icon: FootprintsIcon },
  book: { label: "Reading", icon: BookOpenIcon },
  water: { label: "Water", icon: DropletIcon },
  workout: { label: "Workout", icon: DumbbellIcon },
  stretch: { label: "Stretching", icon: PersonStandingIcon },
  write: { label: "Writing", icon: PenLineIcon },
  music: { label: "Music", icon: GuitarIcon },
  cook: { label: "Cooking", icon: CookingPotIcon },
  sleep: { label: "Sleep", icon: MoonIcon },
  calm: { label: "Mindfulness", icon: BrainIcon },
  code: { label: "Coding", icon: CodeIcon },
} satisfies Record<HabitIcon, { label: string; icon: LucideIcon }>;

export function HabitBadge({
  icon: Icon,
  tone,
  className,
}: {
  icon: LucideIcon;
  tone: Tone;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn("flex size-9 shrink-0 items-center justify-center rounded-[11px]", tones[tone].soft, className)}
    >
      <Icon className="size-[18px]" strokeWidth={2} />
    </span>
  );
}

export function HabitCheck({
  tone,
  state,
  className,
}: {
  tone: Tone;
  state: "open" | "done" | "tiny";
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex size-7 shrink-0 items-center justify-center rounded-full border-[1.5px] transition-colors duration-200 motion-reduce:transition-none",
        state === "open" && "border-foreground/30 group-hover/check:border-foreground/60",
        state === "done" && cn(tones[tone].solid, tones[tone].ring, "text-on-accent"),
        state === "tiny" && cn(tones[tone].soft, tones[tone].ring),
        className,
      )}
    >
      <CheckIcon
        strokeWidth={3}
        className={cn(
          "size-4 transition-transform duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)] motion-reduce:transition-none",
          state === "open" ? "scale-0" : "scale-100",
        )}
      />
    </span>
  );
}

export function ProgressRing({ habit, value }: { habit: Pick<Habit, "type" | "target" | "tone">; value: number }) {
  const share = Math.min(1, value / goalOf(habit));
  return (
    <span aria-hidden className="relative flex size-7 shrink-0 items-center justify-center">
      <svg viewBox="0 0 28 28" className="absolute inset-0 -rotate-90">
        <circle cx="14" cy="14" r="12.75" fill="none" strokeWidth="2.5" className="stroke-foreground/15" />
        {share > 0 ? (
          <circle
            cx="14"
            cy="14"
            r="12.75"
            fill="none"
            strokeWidth="2.5"
            strokeLinecap="round"
            pathLength={100}
            strokeDasharray={`${share * 100} 100`}
            className={cn(tones[habit.tone].stroke, "transition-[stroke-dasharray] duration-200 motion-reduce:transition-none")}
          />
        ) : null}
      </svg>
      <PlusIcon className="size-4" strokeWidth={2.5} />
    </span>
  );
}

export type HeatKind = "off" | "missed" | "held" | "open" | "light" | "mid" | "full";

export function heatCellClass(kind: HeatKind, tone: Tone) {
  switch (kind) {
    case "full": return tones[tone].solid;
    case "mid": return tones[tone].mid;
    case "light": return tones[tone].light;
    case "missed": return "bg-foreground/12";
    case "held": return tone === "sun" ? "border border-dashed border-foreground/60" : "border border-dashed border-sun bg-sun/15";
    case "open": return "border border-foreground/40";
    default: return "bg-foreground/4";
  }
}
