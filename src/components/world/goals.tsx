"use client";

import { useState, useTransition, type FormEvent, type ReactElement, type ReactNode } from "react";
import { CheckIcon, Trash2Icon } from "lucide-react";
import { toast } from "sonner";
import { Choices, TextField } from "@/components/habits/form-controls";
import { HabitBadge, habitIcons, tones } from "@/components/habits/habit-visuals";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { FieldGroup } from "@/components/ui/field";
import { Progress } from "@/components/ui/progress";
import { Spinner } from "@/components/ui/spinner";
import { RewardLabel } from "@/components/world/reward";
import { createGoal, removeGoal } from "@/lib/habits/actions";
import { goalOf, type Habit } from "@/lib/habits/model";
import type { Progress as ProgressData } from "@/lib/habits/progression";
import { addDays } from "@/lib/habits/streaks";
import { MAX_GOAL_DAYS, MAX_GOAL_TARGET, daysBetween, defaultGoalTitle, goalEffort, goalReward, goalUnit, minGoalTarget, plural, shortDate } from "@/lib/habits/world";
import { createGoalSchema } from "@/lib/validations/world";

export type GoalView = ProgressData["goals"][number];
type GoalHabit = Pick<Habit, "id" | "name" | "type" | "target" | "unit" | "tone" | "icon" | "schedule" | "weeklyTarget">;
type Deadline = "none" | "14" | "30" | "90" | "custom";

function suggested(habit: GoalHabit, byAmount: boolean) {
  const times = habit.schedule === "WEEKLY_COUNT" ? Math.max(4, (habit.weeklyTarget ?? 1) * 4) : 20;
  return String(byAmount ? goalOf(habit) * times : times);
}

function GoalForm({ habits, today, onDone }: { habits: GoalHabit[]; today: string; onDone: () => void }) {
  const [habitId, setHabitId] = useState(habits[0].id);
  const habit = habits.find((h) => h.id === habitId) ?? habits[0];
  const [mode, setMode] = useState<"amount" | "times">(habit.type === "COUNT" ? "amount" : "times");
  const byAmount = habit.type === "COUNT" && mode === "amount";
  const [target, setTarget] = useState(suggested(habit, byAmount));
  const [deadline, setDeadline] = useState<Deadline>("none");
  const [custom, setCustom] = useState(addDays(today, 60));
  const [title, setTitle] = useState("");
  const [errors, setErrors] = useState<Record<string, string[] | undefined>>({});
  const [formError, setFormError] = useState<string>();
  const [pending, startTransition] = useTransition();

  const n = Number(target);
  const min = minGoalTarget(habit, byAmount);
  const valid = Number.isInteger(n) && n >= min && n <= MAX_GOAL_TARGET;
  const fallback = valid ? defaultGoalTitle(habit, n, byAmount) : "";
  const end = deadline === "none" ? null : deadline === "custom" ? custom : addDays(today, Number(deadline) - 1);

  function submit(event: FormEvent) {
    event.preventDefault();
    setFormError(undefined);
    const input = { habitId, title, target: n, byAmount, end };
    const parsed = createGoalSchema.safeParse(input);
    if (!parsed.success) return setErrors(parsed.error.flatten().fieldErrors);
    if (n < min) return setErrors({ target: [`Aim for at least ${min}.`] });
    if (!byAmount && end && n > daysBetween(today, end) + 1) {
      return setErrors({ end: [`That leaves ${plural(Math.max(0, daysBetween(today, end) + 1), "day")}. Pick a later date or a smaller target.`] });
    }
    setErrors({});
    startTransition(async () => {
      try {
        const result = await createGoal(input);
        if (result.ok) {
          toast.success("Goal added", { id: "goal-added" });
          onDone();
          return;
        }
        setErrors(result.fieldErrors ?? {});
        setFormError(result.error);
      } catch {
        setFormError("Couldn't add that goal. Check your connection and try again.");
      }
    });
  }

  return (
    <form onSubmit={submit} noValidate className="flex min-w-0 flex-col gap-4">
      <FieldGroup className="gap-4">
        {habits.length > 1 ? (
          <Choices
            legend="Habit"
            value={habitId}
            options={habits.map((h) => ({ value: h.id, label: h.name }))}
            onChange={(id) => {
              const next = habits.find((h) => h.id === id)!;
              const amount = next.type === "COUNT";
              setHabitId(id);
              setMode(amount ? "amount" : "times");
              setTarget(suggested(next, amount));
              setErrors({});
            }}
          />
        ) : null}
        {habit.type === "COUNT" ? (
          <Choices
            legend="What counts?"
            value={mode}
            options={[
              { value: "amount", label: habit.unit ? `Total ${habit.unit}` : "Total amount" },
              { value: "times", label: "Check-ins" },
            ]}
            onChange={(m) => {
              setMode(m);
              setTarget(suggested(habit, m === "amount"));
              setErrors({});
            }}
          />
        ) : null}
        <TextField
          label={byAmount ? (habit.unit ? `Total ${habit.unit}` : "Total amount") : "Number of check-ins"}
          type="number"
          inputMode="numeric"
          min={min}
          max={MAX_GOAL_TARGET}
          value={target}
          onChange={(e) => setTarget(e.target.value)}
          error={errors.target?.[0]}
          hint={byAmount ? "Everything you log adds up, including partial days." : "Tiny versions count too."}
        />
        <Choices
          legend="Deadline"
          value={deadline}
          onChange={(v) => {
            setDeadline(v);
            setErrors({});
          }}
          options={[
            { value: "none", label: "No deadline" },
            { value: "14", label: "2 weeks" },
            { value: "30", label: "30 days" },
            { value: "90", label: "90 days" },
            { value: "custom", label: "Pick a date" },
          ]}
        />
        {deadline === "custom" ? (
          <TextField label="Finish by" type="date" min={today} max={addDays(today, MAX_GOAL_DAYS)} value={custom} onChange={(e) => setCustom(e.target.value)} error={errors.end?.[0]} className="h-11 dark:[color-scheme:dark]" />
        ) : errors.end?.[0] ? (
          <p role="alert" className="-mt-2 text-sm text-destructive">{errors.end[0]}</p>
        ) : end ? (
          <p className="-mt-2 text-sm text-muted-foreground">Finish by {shortDate(end, true)}.</p>
        ) : null}
        <TextField label="Name (optional)" placeholder={fallback || "Finish my first book"} maxLength={60} value={title} onChange={(e) => setTitle(e.target.value)} error={errors.title?.[0]} />
        {valid ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-foreground/5 px-3.5 py-2.5 text-sm">
            <span className="font-medium">Reward</span>
            <RewardLabel reward={goalReward({ effort: goalEffort(habit, n, byAmount) })} />
          </div>
        ) : null}
      </FieldGroup>
      <div className="sticky -bottom-5 -mx-5 -mb-5 flex flex-col gap-3 border-t bg-popover px-5 py-4 sm:-bottom-6 sm:-mx-6 sm:-mb-6 sm:px-6">
        {formError ? (
          <Alert variant="destructive">
            <AlertDescription>{formError}</AlertDescription>
          </Alert>
        ) : null}
        <Button type="submit" size="lg" className="w-full" disabled={pending}>
          {pending ? <Spinner data-icon="inline-start" /> : null}
          {pending ? "Adding goal" : "Add goal"}
        </Button>
      </div>
    </form>
  );
}

export function NewGoalDialog({ habits, today, trigger, children }: { habits: GoalHabit[]; today: string; trigger: ReactElement; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={trigger}>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>New goal</DialogTitle>
          <DialogDescription>Pick a finish line{habits.length === 1 ? ` for ${habits[0].name}` : ""}. Progress counts from today.</DialogDescription>
        </DialogHeader>
        <GoalForm habits={habits} today={today} onDone={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}

function RemoveGoal({ goal }: { goal: GoalView }) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  function remove() {
    startTransition(async () => {
      try {
        const result = await removeGoal(goal.id);
        if (!result.ok) return void toast.error(result.error ?? "Couldn't remove that goal.");
        toast.success("Goal removed");
        setOpen(false);
      } catch {
        toast.error("Couldn't remove that goal. Check your connection and try again.");
      }
    });
  }
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="ghost" size="icon-lg" className="-my-2 -mr-2 size-10 text-muted-foreground" aria-label={`Remove goal ${goal.title}`} />}>
        <Trash2Icon />
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Remove this goal?</DialogTitle>
          <DialogDescription className="break-words">“{goal.title}” will be gone. Your check-ins stay.</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-2">
          <Button variant="destructive" size="lg" disabled={pending} onClick={remove}>
            {pending ? <Spinner data-icon="inline-start" /> : null}
            Remove goal
          </Button>
          <Button variant="ghost" size="lg" onClick={() => setOpen(false)}>Keep it</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function deadlineLabel(end: string | null, today: string) {
  if (!end) return "No deadline";
  const left = daysBetween(today, end);
  if (left === 0) return "Last day";
  return left <= 14 ? `${plural(left + 1, "day")} left` : `By ${shortDate(end)}`;
}

export function GoalItem({ goal, habit, today, paused = false }: { goal: GoalView; habit: GoalHabit; today: string; paused?: boolean }) {
  const amount = `${goal.progress.toLocaleString("en-US")} of ${goal.target.toLocaleString("en-US")} ${goalUnit(habit, goal.byAmount, goal.target)}`;
  return (
    <li className="flex flex-col gap-3 rounded-[20px] border bg-card p-4">
      <div className="flex items-start gap-3">
        <HabitBadge icon={goal.status === "reached" ? CheckIcon : habitIcons[habit.icon].icon} tone={habit.tone} className="size-10 rounded-xl" />
        <div className="min-w-0 flex-1">
          <p className="text-[15px] leading-5 font-medium break-words">{goal.title}</p>
          <p className="mt-0.5 text-[13px] leading-[18px] break-words text-muted-foreground tabular-nums">
            {goal.reachedOn
              ? `Reached ${shortDate(goal.reachedOn, true)}`
              : goal.status === "ended"
                ? `${amount} · Ended ${shortDate(goal.end!)}`
                : `${amount} · ${paused ? "Paused" : deadlineLabel(goal.end, today)}`}
          </p>
        </div>
        {goal.status === "reached" ? null : <RemoveGoal goal={goal} />}
      </div>
      {goal.status === "active" ? (
        <>
          <Progress value={goal.progress} max={goal.target} aria-label={`Progress on ${goal.title}`} indicatorClassName={tones[habit.tone].solid} />
          <RewardLabel reward={goalReward(goal)} />
        </>
      ) : null}
    </li>
  );
}
