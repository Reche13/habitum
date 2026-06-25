import type { ReactNode } from "react";
import { CheckIcon, FlameIcon, MinusIcon, ShieldCheckIcon, XIcon } from "lucide-react";
import { tones } from "@/components/habits/habit-visuals";
import { toDbDate, type Tone } from "@/lib/habits/model";
import type { Day, DayStatus, Rate, Streak } from "@/lib/habits/streaks";
import { cn } from "@/lib/utils";

export function StreakIcon({ streak, className }: { streak: Streak; className?: string }) {
  if (streak.held) return <ShieldCheckIcon aria-hidden className={cn("size-4 shrink-0 text-sun", className)} strokeWidth={2.25} />;
  return (
    <FlameIcon
      aria-hidden
      className={cn("size-4 shrink-0", streak.current > 0 ? "fill-coral text-coral" : "text-muted-foreground", className)}
    />
  );
}

export function StreakCount({ streak, className }: { streak: Streak; className?: string }) {
  if (streak.current === 0) return null;
  return (
    <span
      title={streakDescription(streak)}
      className={cn("inline-flex shrink-0 items-center gap-1 text-sm font-semibold tabular-nums", className)}
    >
      <StreakIcon streak={streak} />
      <span
        aria-hidden
        key={streak.current}
        className="motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-1 motion-safe:duration-200"
      >
        {streak.current}
        {streak.unit === "week" ? "w" : ""}
      </span>
      <span className="sr-only">{streakDescription(streak)}</span>
    </span>
  );
}

export function streakDescription(streak: Streak) {
  return `${streak.current}-${streak.unit} streak${streak.held ? ", held after a miss" : ""}`;
}

export function HeldNote({ title = "Streak held. Don't miss twice.", children, className }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn("flex gap-3 rounded-xl bg-sun/12 px-3.5 py-3", className)}>
      <ShieldCheckIcon aria-hidden className="mt-0.5 size-[18px] shrink-0 text-sun" />
      <div className="min-w-0">
        <p className="text-sm font-semibold">{title}</p>
        <p className="mt-0.5 text-[13px] leading-5 break-words text-muted-foreground">{children}</p>
      </div>
    </div>
  );
}

export function Stat({ label, value, icon }: { label: string; value: string; icon?: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-[13px] text-muted-foreground">{label}</dt>
      <dd className="mt-1 flex items-center gap-1.5 text-lg font-semibold tracking-tight tabular-nums">
        {icon}
        {value}
      </dd>
    </div>
  );
}

export function rateLabel(rate: Rate) {
  return rate.percent === null ? "–" : `${rate.percent}%`;
}

const statusText: Record<DayStatus, string> = {
  done: "Done",
  held: "Held",
  missed: "Missed",
  off: "Nothing due",
  open: "Still open",
};

const weekday = (date: string, style: "narrow" | "long") =>
  new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: style }).format(toDbDate(date));

function DayMark({ status, tone, small = false }: { status: DayStatus; tone: Tone; small?: boolean }) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex aspect-square shrink-0 items-center justify-center rounded-full",
        small ? "size-4 [&_svg]:size-2.5" : "w-full max-w-10 [&_svg]:size-4",
        status === "done" && cn(tones[tone].solid, "text-on-accent"),
        status === "held" && "border-[1.5px] border-dashed border-sun bg-sun/12 text-sun",
        status === "missed" && "bg-foreground/8 text-muted-foreground",
        status === "off" && "text-foreground/35",
        status === "open" && "border-[1.5px] border-foreground/30",
      )}
    >
      {status === "done" ? <CheckIcon strokeWidth={3} /> : null}
      {status === "held" ? <ShieldCheckIcon /> : null}
      {status === "missed" ? <XIcon /> : null}
      {status === "off" ? <MinusIcon /> : null}
    </span>
  );
}

export function miniStripDescription(week: Day[]) {
  const count = (status: DayStatus) => week.filter((d) => d.status === status).length;
  const parts = [`${count("done")} done`];
  if (count("held")) parts.push(`${count("held")} held`);
  if (count("missed")) parts.push(`${count("missed")} missed`);
  return `last 7 days: ${parts.join(", ")}`;
}

export function MiniStrip({ week, tone }: { week: Day[]; tone: Tone }) {
  return (
    <span className="mt-1 flex items-center gap-[3px]">
      <span className="sr-only">{miniStripDescription(week)}</span>
      {week.map(({ date, status }) => (
        <span key={date} aria-hidden className="flex size-2.5 items-center justify-center">
          <span
            className={cn(
              "size-full rounded-[3px] transition-colors duration-200 motion-reduce:transition-none",
              status === "done" && tones[tone].solid,
              status === "held" && cn("size-2 rotate-45 rounded-[1.5px] border-[1.5px]", tone === "sun" ? "border-foreground/70" : "border-sun"),
              status === "missed" && "bg-foreground/18",
              status === "off" && "h-0.5 w-1.5 bg-foreground/25",
              status === "open" && "border border-foreground/40",
            )}
          />
        </span>
      ))}
    </span>
  );
}

export function WeekStrip({ week, tone, weekly = false }: { week: { date: string; status: DayStatus }[]; tone: Tone; weekly?: boolean }) {
  const label = (status: DayStatus) => (weekly && status === "off" ? "No check-in" : statusText[status]);
  const shown = (Object.keys(statusText) as DayStatus[]).filter((s) => week.some((d) => d.status === s));
  return (
    <div>
      <ol className="grid grid-cols-7 gap-1.5">
        {week.map(({ date, status }, i) => {
          const isToday = i === week.length - 1;
          const name = isToday ? "Today" : weekday(date, "long");
          return (
            <li key={date} className="flex flex-col items-center gap-2" title={`${name}: ${label(status).toLowerCase()}`}>
              <span aria-hidden className={cn("text-xs text-muted-foreground", isToday && "font-semibold text-foreground")}>
                {weekday(date, "narrow")}
              </span>
              <span className="sr-only">{`${name}: ${label(status).toLowerCase()}`}</span>
              <DayMark status={status} tone={tone} />
            </li>
          );
        })}
      </ol>
      <ul aria-hidden className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
        {shown.map((status) => (
          <li key={status} className="flex items-center gap-1.5">
            <DayMark status={status} tone={tone} small />
            {label(status)}
          </li>
        ))}
      </ul>
    </div>
  );
}
