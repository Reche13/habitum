"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowUpIcon, CheckIcon, SproutIcon, ZapIcon } from "lucide-react";
import { habitCell } from "@/components/habits/activity";
import { HabitCheck, ProgressRing, heatCellClass, tones, type HeatKind } from "@/components/habits/habit-visuals";
import { milestoneIcons } from "@/components/habits/progression";
import { HeldNote, MiniStrip, Stat, StreakCount, StreakIcon, WeekStrip, rateLabel } from "@/components/habits/streak";
import { HabitMark } from "@/components/preview/habit-mark";
import { SAMPLE_TODAY, heldExample, sampleDetail, sampleHabits, sampleProgress, sampleRows } from "@/components/preview/sample";
import { Scene } from "@/components/world/art";
import { goalOf, stepOf, toDbDate, type CheckInState, type Habit } from "@/lib/habits/model";
import { FULL_XP, TINY_XP, xpFor } from "@/lib/habits/progression";
import { streakLabel, withToday, type Day } from "@/lib/habits/streaks";
import { companionName, goalUnit, plural } from "@/lib/habits/world";
import { cn } from "@/lib/utils";

const progress = sampleProgress();

function Panel({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      aria-hidden
      className={cn(
        "w-full max-w-[310px] rounded-[20px] bg-card p-4 text-sm text-card-foreground shadow-lift select-none",
        className,
      )}
    >
      {children}
    </div>
  );
}

function useInView<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [ready, setReady] = useState(false);
  const [inView, setInView] = useState(true);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    setReady(true);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rect = node.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.9 && rect.bottom > 0) return;
    setInView(false);
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setInView(true);
        observer.disconnect();
      },
      { threshold: 0.3 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return { ref, ready, inView };
}

function Bar({ value, max, color = "bg-sun", className }: { value: number; max: number; color?: string; className?: string }) {
  const { ref, ready, inView } = useInView<HTMLDivElement>();
  const width = ready && !inView ? 0 : (value / max) * 100;
  return (
    <div ref={ref} className={cn("h-2 overflow-hidden rounded-full bg-foreground/10", className)}>
      <div
        className={cn("h-full rounded-full transition-[width] duration-1000 ease-out motion-reduce:transition-none", color)}
        style={{ width: `${width}%` }}
      />
    </div>
  );
}

const field = "flex h-9 items-center rounded-lg border border-input bg-card px-3 text-[13px] dark:bg-input/30";

function Field({ label, value }: { label: string; value: string | number | null }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <span className="truncate text-xs font-medium">{label}</span>
      <span className={field}><span className="truncate">{value}</span></span>
    </div>
  );
}

const draftSentence = "Read 20 pages after dinner";

export function DraftPreview() {
  const habit = sampleHabits.read;
  const { ref, ready, inView } = useInView<HTMLDivElement>();
  const [typed, setTyped] = useState(draftSentence.length);

  useEffect(() => {
    if (!ready || !inView) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setTyped(0);
    let n = 0;
    const id = window.setInterval(() => {
      n += 1;
      setTyped(n);
      if (n >= draftSentence.length) window.clearInterval(id);
    }, 90);
    return () => window.clearInterval(id);
  }, [ready, inView]);

  const filled = typed >= draftSentence.length;

  return (
    <div ref={ref} className="w-full max-w-[310px]">
      <Panel className="flex flex-col gap-3">
        <div className="flex flex-col gap-2 border-b pb-3">
          <span className="text-xs font-medium">Describe it in a sentence</span>
          <div className={cn(field, "h-10 gap-2 rounded-full pr-1 pl-3.5")}>
            <span className="min-w-0 flex-1 truncate">
              {draftSentence.slice(0, typed)}
              <span aria-hidden className={cn("ml-px inline-block h-3.5 w-px translate-y-0.5 bg-foreground", filled ? "opacity-0" : "motion-safe:animate-pulse")} />
            </span>
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
              <ArrowUpIcon className="size-4" />
            </span>
          </div>
          <p className={cn("truncate text-xs text-muted-foreground transition-opacity duration-500", filled ? "opacity-100" : "opacity-0")}>
            Filled in below. Check it before adding.
          </p>
        </div>
        <div className={cn("flex flex-col gap-3 transition-opacity duration-700 motion-reduce:transition-none", filled ? "opacity-100" : "opacity-35")}>
          <Field label="Habit" value={filled ? habit.name : ""} />
          <div className="grid grid-cols-2 gap-2.5">
            <Field label="Daily target" value={filled ? habit.target : ""} />
            <Field label="Unit" value={filled ? habit.unit : ""} />
          </div>
          <Field label="Cue (optional)" value={filled ? habit.cue : ""} />
        </div>
      </Panel>
    </div>
  );
}

function Row({ habit, state, week, streak, children }: { habit: Habit; state: CheckInState; week?: Day[]; streak?: ReactNode; children?: ReactNode }) {
  const isCount = habit.type === "COUNT";
  const check = state.tiny ? "tiny" : state.completed ? "done" : "open";
  return (
    <div className="rounded-2xl bg-card p-2.5 pr-3 ring-1 ring-foreground/8">
      <div className="flex items-center gap-3">
        <HabitMark habit={habit} className={cn(state.completed && "opacity-70")} />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className={cn("truncate leading-5 font-medium", state.completed && "text-muted-foreground")}>{habit.name}</span>
          <span className={cn("text-xs leading-4 text-muted-foreground tabular-nums", !state.tiny && "truncate")}>
            {state.tiny ? (
              `Tiny version: ${habit.tinyVersion}`
            ) : isCount ? (
              <span className={cn(state.value > 0 && !state.completed && "font-medium text-foreground")}>
                {state.value} of {goalOf(habit)} {habit.unit}
              </span>
            ) : (
              habit.cue
            )}
          </span>
          {week ? <MiniStrip week={week} tone={habit.tone} /> : null}
        </div>
        {streak}
        {isCount && !state.completed ? (
          <span className="flex items-center gap-1.5">
            <span className="text-xs font-medium text-muted-foreground tabular-nums">+{stepOf(habit)}</span>
            <ProgressRing habit={habit} value={state.value} />
          </span>
        ) : (
          <HabitCheck tone={habit.tone} state={check} />
        )}
      </div>
      {children}
    </div>
  );
}

export function CheckInPreview() {
  const rows = sampleRows
    .filter((h) => h.id !== "stretch")
    .map((habit) => ({ habit, state: habit.id === "read" ? { value: 10, tiny: false, completed: false } : habit.checkIn }));
  const xp = rows.reduce((sum, r) => sum + xpFor(r.habit, r.state), 0);
  return (
    <Panel className="bg-panel p-3">
      <div className="mb-3 flex items-center justify-between gap-2 px-1 pt-1">
        <p className="text-base font-semibold tracking-tight">Today</p>
        <span className="flex items-center gap-1.5 rounded-full bg-ink px-2.5 py-1 text-xs font-semibold text-ink-foreground tabular-nums dark:ring-1 dark:ring-white/12">
          <ZapIcon className="size-3.5 fill-sun text-sun" />+{xp} XP
        </span>
      </div>
      <div className="flex flex-col gap-2">
        {rows.map(({ habit, state }) => (
          <Row key={habit.id} habit={habit} state={state} week={[...habit.recent, { date: SAMPLE_TODAY, status: state.completed ? "done" : "open" }]} />
        ))}
      </div>
    </Panel>
  );
}

export function WorldPreview() {
  const { journey, prefs, form, steps, goals, quests } = progress;
  const goal = goals[0];
  const quest = quests.find((q) => !q.done) ?? quests[0];
  return (
    <Panel className="overflow-hidden p-0">
      <Scene region={journey.region.id} sky={prefs.sky} kind={prefs.companion} form={form.index} accessory={prefs.accessory} motion className="h-32" />
      <div className="flex flex-col gap-3 p-4">
        <div>
          <div className="flex items-baseline justify-between gap-2">
            <p className="font-semibold">{journey.region.name}</p>
            <p className="truncate text-xs text-muted-foreground">{companionName(prefs)} · {form.stage.name}</p>
          </div>
          <Bar value={steps - journey.from} max={journey.next.at - journey.from} color="bg-foreground" className="mt-2" />
          <p className="mt-2 text-xs font-medium tabular-nums">{plural(journey.left, "step")} to {journey.next.name}.</p>
        </div>
        <div className="border-t pt-3">
          <div className="flex items-baseline justify-between gap-2">
            <p className="truncate font-medium">{goal.title}</p>
            <p className="shrink-0 text-xs text-muted-foreground tabular-nums">{goal.progress} of {goal.target} {goalUnit(sampleHabits.read, goal.byAmount, goal.target)}</p>
          </div>
          <Bar value={goal.progress} max={goal.target} color={tones.sky.solid} className="mt-2" />
        </div>
        <div className="border-t pt-3">
          <div className="flex items-baseline justify-between gap-2">
            <p className="truncate font-medium">{quest.label}</p>
            {quest.done ? (
              <span className="flex items-center gap-1 text-xs font-medium"><CheckIcon className="size-3.5 text-leaf" strokeWidth={3} />Done</span>
            ) : (
              <p className="text-xs text-muted-foreground tabular-nums">{quest.progress}/{quest.target}</p>
            )}
          </div>
          <Bar value={quest.progress} max={quest.target} color={quest.done ? "bg-leaf" : "bg-foreground"} className="mt-2" />
        </div>
      </div>
    </Panel>
  );
}

export function StreakPreview() {
  const { habit, streak, week } = heldExample;
  return (
    <Panel className="flex max-w-[370px] flex-col gap-5 p-5">
      <div className="flex items-center gap-3">
        <HabitMark habit={habit} className="size-10 rounded-xl" />
        <p className="min-w-0 flex-1 text-base font-semibold">Last 7 days</p>
        <StreakCount streak={streak} />
      </div>
      <WeekStrip week={week} tone={habit.tone} />
      <HeldNote>You missed the last scheduled day. Check in today to keep going.</HeldNote>
    </Panel>
  );
}

const legend: [HeatKind, string][] = [["full", "Done"], ["mid", "Tiny version"], ["light", "Partly done"], ["held", "Held"], ["missed", "Missed"]];

export function HeatmapPreview() {
  const habit = sampleHabits.read;
  const { stats, days } = sampleDetail("read");
  const cells = days.map((d) => habitCell(d, habit));
  const offset = (toDbDate(cells[0].date).getUTCDay() + 6) % 7;
  const columns = Math.ceil((offset + cells.length) / 7);
  const { ref, ready, inView } = useInView<HTMLDivElement>();
  return (
    <div ref={ref} className="w-full max-w-[370px]">
    <Panel className="max-w-none p-5">
      <div className="flex items-center gap-3">
        <HabitMark habit={habit} />
        <div>
          <p className="text-base font-semibold">Last 90 days</p>
          <p className="text-xs text-muted-foreground tabular-nums">{habit.name} · {stats.totalDone} check-ins</p>
        </div>
      </div>
      <div className="mt-5 grid grid-flow-col grid-rows-7 gap-[3px] sm:gap-1" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
        {Array.from({ length: offset }, (_, i) => <span key={i} />)}
        {cells.map((cell, index) => (
          <span
            key={cell.date}
            className={cn(
              "aspect-square rounded-[4px] transition-opacity duration-500 motion-reduce:transition-none",
              heatCellClass(cell.kind, habit.tone),
              ready && !inView ? "opacity-0" : "opacity-100",
            )}
            style={ready && inView ? { transitionDelay: `${Math.min(index, 48) * 16}ms` } : undefined}
          />
        ))}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-3 gap-y-1.5 text-xs text-muted-foreground">
        {legend.filter(([kind]) => cells.some((c) => c.kind === kind)).map(([kind, label]) => (
          <li key={kind} className="flex items-center gap-1.5">
            <span className={cn("size-3 rounded-[3px]", heatCellClass(kind, habit.tone))} />
            {label}
          </li>
        ))}
      </ul>
      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3.5 border-t border-foreground/8 pt-4">
        <Stat label="Current streak" value={streakLabel(stats.streak.current, "day")} icon={<StreakIcon streak={stats.streak} className="size-5" />} />
        <Stat label="Best streak" value={streakLabel(stats.streak.best, "day")} />
        <Stat label="7-day completion" value={rateLabel(stats.rate7)} />
        <Stat label="30-day completion" value={rateLabel(stats.rate30)} />
      </dl>
    </Panel>
    </div>
  );
}

export function LevelPreview() {
  const { level, xp, todayXp, milestones } = progress;
  const reached = milestones.filter((m) => m.reachedOn).sort((a, b) => b.reachedOn!.localeCompare(a.reachedOn!))[0];
  const next = milestones.filter((m) => !m.reachedOn).sort((a, b) => b.progress / b.goal - a.progress / a.goal)[0];
  return (
    <div aria-hidden className="flex w-full max-w-[340px] flex-col gap-3">
      <Panel className="max-w-none p-5">
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-lg font-semibold tracking-tight tabular-nums">Level {level.level}</p>
          <p className="text-sm text-muted-foreground tabular-nums">{level.into} / {level.size} XP</p>
        </div>
        <Bar value={level.into} max={level.size} className="mt-3" />
        <p className="mt-3 text-[13px] leading-5 text-muted-foreground tabular-nums">
          {todayXp} XP today, {xp.toLocaleString("en-US")} XP in total. A check-in earns {FULL_XP} and a tiny version earns {TINY_XP}.
        </p>
      </Panel>
      <Panel className="ml-auto flex max-w-[300px] flex-col gap-2 p-2.5">
        {[reached, next].map((m) => {
          const Icon = milestoneIcons[m.id];
          return (
            <div key={m.id} className={cn("flex items-center gap-3 rounded-xl border p-2.5", !m.reachedOn && "border-dashed border-foreground/20")}>
              <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-[11px]", m.reachedOn ? "bg-sun/16 text-sun" : "bg-foreground/6 text-muted-foreground")}>
                <Icon className="size-[18px]" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{m.title}</p>
                <p className="text-xs text-muted-foreground">{m.reachedOn ? "Achievement unlocked" : m.text}</p>
              </div>
              {m.reachedOn ? null : <span className="text-xs text-muted-foreground tabular-nums">{m.progress}/{m.goal}</span>}
            </div>
          );
        })}
      </Panel>
    </div>
  );
}

export function TinyPreview() {
  const [, read, , stretch] = sampleRows;
  const tiny: CheckInState = { value: 0, tiny: true, completed: true };
  return (
    <Panel className="flex max-w-[350px] flex-col gap-2 bg-panel p-3">
      <Row habit={stretch} state={stretch.checkIn} week={[...stretch.recent, { date: SAMPLE_TODAY, status: "open" }]}>
        <div className="mt-2 pl-12">
          <span className="inline-flex min-h-8 max-w-full items-center gap-1.5 rounded-full bg-foreground/6 px-3 py-1 text-xs font-medium">
            <SproutIcon className="size-3.5 shrink-0 text-muted-foreground" />
            <span><span className="text-muted-foreground">Tiny version:</span> {stretch.tinyVersion}</span>
          </span>
        </div>
      </Row>
      <Row
        habit={read}
        state={tiny}
        week={[...read.recent, { date: SAMPLE_TODAY, status: "done" }]}
        streak={<StreakCount streak={withToday(read.streak, true)} />}
      />
    </Panel>
  );
}
