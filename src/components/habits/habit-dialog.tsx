"use client";

import { useId, useState, useTransition, type FormEvent, type ReactElement, type ReactNode } from "react";
import { CheckIcon } from "lucide-react";
import { toast } from "sonner";
import { DraftInput } from "@/components/habits/draft-input";
import type { HabitDraft } from "@/lib/habits/draft";
import { Choices, TextField, focusRing } from "@/components/habits/form-controls";
import { HabitBadge, habitIcons, tones } from "@/components/habits/habit-visuals";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { FieldGroup, FieldLegend, FieldSet } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { createHabit, updateHabit } from "@/lib/habits/actions";
import { unitOf } from "@/lib/habits/streaks";
import { HABIT_ICONS, MAX_TARGET, TONES, type Habit, type HabitIcon, type HabitType, type ScheduleKind, type Tone } from "@/lib/habits/model";
import { cn } from "@/lib/utils";
import { createHabitSchema } from "@/lib/validations/habit";

function HabitForm({ habit, initialTone, onDone }: { habit?: Habit; initialTone: Tone; onDone: () => void }) {
  const id = useId();
  const [name, setName] = useState(habit?.name ?? "");
  const [type, setType] = useState<HabitType>(habit?.type ?? "BOOLEAN");
  const [target, setTarget] = useState(habit?.target ? String(habit.target) : "");
  const [unit, setUnit] = useState(habit?.unit ?? "");
  const [schedule, setSchedule] = useState<ScheduleKind>(habit?.schedule ?? "DAILY");
  const [weeklyTarget, setWeeklyTarget] = useState(habit?.weeklyTarget ?? 3);
  const [cue, setCue] = useState(habit?.cue ?? "");
  const [tinyVersion, setTinyVersion] = useState(habit?.tinyVersion ?? "");
  const [tone, setTone] = useState<Tone>(habit?.tone ?? initialTone);
  const [icon, setIcon] = useState<HabitIcon>(habit?.icon ?? "sprout");
  const [errors, setErrors] = useState<Record<string, string[] | undefined>>({});
  const [formError, setFormError] = useState<string>();
  const [pending, startTransition] = useTransition();

  function applyDraft(draft: HabitDraft) {
    setName(draft.name);
    setType(draft.type);
    setTarget(draft.target ? String(draft.target) : "");
    setUnit(draft.unit ?? "");
    setSchedule(draft.schedule);
    setWeeklyTarget(draft.weeklyTarget ?? 3);
    setCue(draft.cue ?? "");
    setTinyVersion(draft.tinyVersion ?? "");
    setIcon(draft.icon);
    setErrors({});
    setFormError(undefined);
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const input = {
      name,
      type,
      target: target.trim() ? Number(target) : null,
      unit,
      schedule,
      weeklyTarget,
      cue,
      tinyVersion,
      tone,
      icon,
    };
    setFormError(undefined);
    const parsed = createHabitSchema.safeParse(input);
    if (!parsed.success) {
      setErrors(parsed.error.flatten().fieldErrors);
      return;
    }
    setErrors({});
    startTransition(async () => {
      try {
        const result = habit ? await updateHabit(habit.id, input) : await createHabit(input);
        if (result.ok) {
          toast.success(habit ? "Changes saved" : `${parsed.data.name} added`, { id: "habit-added" });
          onDone();
          return;
        }
        setErrors(result.fieldErrors ?? {});
        setFormError(result.error);
      } catch {
        setFormError("Couldn't save that habit. Check your connection and try again.");
      }
    });
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      {habit ? null : <DraftInput onDraft={applyDraft} />}
      <FieldGroup className="gap-4">
        <TextField label="Habit" placeholder="Read" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} error={errors.name?.[0]} />
        {habit ? null : (
          <Choices
            legend="How do you track it?"
            value={type}
            onChange={setType}
            options={[
              { value: "BOOLEAN", label: "Done or not" },
              { value: "COUNT", label: "Count" },
            ]}
          />
        )}
        {type === "COUNT" ? (
          <div className="grid grid-cols-2 items-start gap-3">
            <TextField label="Daily target" type="number" inputMode="numeric" min={1} max={MAX_TARGET} placeholder="20" value={target} onChange={(e) => setTarget(e.target.value)} error={errors.target?.[0]} />
            <TextField label="Unit" placeholder="pages" maxLength={20} value={unit} onChange={(e) => setUnit(e.target.value)} error={errors.unit?.[0]} />
          </div>
        ) : null}
        {habit && type === "COUNT" && target && Number(target) !== habit.target ? (
          <p role="status" className="-mt-1 text-sm text-muted-foreground">The new target starts today. Earlier days stay as they were.</p>
        ) : null}
        <Choices
          legend="How often?"
          value={schedule}
          onChange={setSchedule}
          options={[
            { value: "DAILY", label: "Every day" },
            { value: "WEEKDAYS", label: "Weekdays" },
            { value: "WEEKLY_COUNT", label: "Times a week" },
          ]}
        />
        {schedule === "WEEKLY_COUNT" ? (
          <Choices
            legend="Days per week"
            value={weeklyTarget}
            onChange={setWeeklyTarget}
            options={[1, 2, 3, 4, 5, 6].map((n) => ({ value: n, label: String(n) }))}
          />
        ) : null}
        {habit && (schedule !== habit.schedule || (schedule === "WEEKLY_COUNT" && weeklyTarget !== habit.weeklyTarget)) ? (
          <p role="status" className="-mt-1 rounded-xl bg-foreground/5 px-3.5 py-2.5 text-sm text-muted-foreground">
            {unitOf(schedule) !== unitOf(habit.schedule)
              ? `Your streak will now count ${unitOf(schedule)}s, so it starts fresh. Past check-ins stay.`
              : schedule === "WEEKLY_COUNT"
                ? "The new target applies to this whole week. Earlier weeks keep the old one."
                : "The new schedule starts today. Earlier days keep the old one."}
          </p>
        ) : null}
        <div className="grid items-start gap-4 sm:grid-cols-2 sm:gap-3">
          <TextField label="Cue (optional)" placeholder="After dinner" maxLength={60} value={cue} onChange={(e) => setCue(e.target.value)} error={errors.cue?.[0]} />
          <TextField
            label="Tiny version (optional)"
            placeholder="Read 2 pages"
            maxLength={60}
            value={tinyVersion}
            onChange={(e) => setTinyVersion(e.target.value)}
            error={errors.tinyVersion?.[0]}
          />
        </div>
        <p className="-mt-2 text-sm text-muted-foreground">A cue is when you&apos;ll do it. A tiny version is for busy days.</p>
        <FieldSet className="gap-1">
          <FieldLegend variant="label">Color</FieldLegend>
          <div className="flex gap-2">
            {TONES.map((t) => (
              <label key={t} className={cn("flex size-10 cursor-pointer items-center justify-center rounded-full text-on-accent", tones[t].solid, focusRing)}>
                <input type="radio" className="sr-only" name={`${id}-tone`} aria-label={tones[t].label} checked={tone === t} onChange={() => setTone(t)} />
                {tone === t ? <CheckIcon aria-hidden className="size-5" strokeWidth={3} /> : null}
              </label>
            ))}
          </div>
        </FieldSet>
        <FieldSet className="gap-1">
          <FieldLegend variant="label">Icon</FieldLegend>
          <div className="grid grid-cols-6 gap-1 sm:grid-cols-12 sm:gap-0.5">
            {HABIT_ICONS.map((key) => {
              const { icon: Icon, label } = habitIcons[key];
              return (
                <label
                  key={key}
                  title={label}
                  className={cn(
                    "flex aspect-square cursor-pointer items-center justify-center rounded-[12px] border-2",
                    focusRing,
                    icon === key ? tones[tone].ring : "border-transparent text-muted-foreground hover:bg-muted",
                  )}
                >
                  <input type="radio" className="sr-only" name={`${id}-icon`} aria-label={label} checked={icon === key} onChange={() => setIcon(key)} />
                  {icon === key ? <HabitBadge icon={Icon} tone={tone} className="size-full rounded-[9px]" /> : <Icon aria-hidden className="size-[18px]" />}
                </label>
              );
            })}
          </div>
        </FieldSet>
      </FieldGroup>
      <div className="sticky -bottom-5 -mx-5 -mb-5 flex flex-col gap-3 border-t bg-popover px-5 py-4 sm:-bottom-6 sm:-mx-6 sm:-mb-6 sm:px-6">
        {formError ? (
          <Alert variant="destructive">
            <AlertDescription>{formError}</AlertDescription>
          </Alert>
        ) : null}
        <Button type="submit" size="lg" className="w-full" disabled={pending}>
          {pending ? <Spinner data-icon="inline-start" /> : null}
          {habit ? (pending ? "Saving" : "Save changes") : pending ? "Adding habit" : "Add habit"}
        </Button>
      </div>
    </form>
  );
}

type TriggerProps = { trigger: ReactElement; children: ReactNode };

function HabitDialog({ trigger, children, habit, initialTone }: TriggerProps & { habit?: Habit; initialTone: Tone }) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={trigger}>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{habit ? "Edit habit" : "New habit"}</DialogTitle>
          <DialogDescription>
            {habit ? "Changes apply going forward. Your history stays as it was." : "Start smaller than you think you need."}
          </DialogDescription>
        </DialogHeader>
        <HabitForm habit={habit} initialTone={initialTone} onDone={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}

export function NewHabitDialog({ activeCount, ...props }: TriggerProps & { activeCount: number }) {
  return <HabitDialog {...props} initialTone={TONES[activeCount % TONES.length]} />;
}

export function EditHabitDialog({ habit, ...props }: TriggerProps & { habit: Habit }) {
  return <HabitDialog {...props} habit={habit} initialTone={habit.tone} />;
}
