"use client";

import { useId, useState, type FormEvent, type RefObject } from "react";
import { MinusIcon, PlusIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { MAX_COUNT, goalOf, stepOf, type Habit } from "@/lib/habits/model";

function CountForm({ habit, initial, onSave }: { habit: Habit; initial: number; onSave: (value: number) => void }) {
  const id = useId();
  const [draft, setDraft] = useState(String(initial));
  const goal = goalOf(habit);
  const step = stepOf(habit);
  const value = Number(draft);
  const valid = draft.trim() !== "" && Number.isInteger(value) && value >= 0 && value <= MAX_COUNT;
  const base = valid ? value : 0;

  function submit(event: FormEvent) {
    event.preventDefault();
    if (valid) onSave(value);
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5">
      <Field data-invalid={!valid || undefined}>
        <FieldLabel htmlFor={id}>{habit.unit ? `Today's total (${habit.unit})` : "Today's total"}</FieldLabel>
        <div className="flex items-center gap-2">
          <Button type="button" variant="outline" size="icon-lg" className="size-11" aria-label={`Subtract ${step}`} disabled={base === 0} onClick={() => setDraft(String(Math.max(0, base - step)))}>
            <MinusIcon />
          </Button>
          <Input
            id={id}
            type="number"
            inputMode="numeric"
            min={0}
            max={MAX_COUNT}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onFocus={(e) => e.target.select()}
            aria-invalid={!valid || undefined}
            className="h-11 text-center text-lg font-semibold tabular-nums [appearance:textfield] md:text-lg [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
          />
          <Button type="button" variant="outline" size="icon-lg" className="size-11" aria-label={`Add ${step}`} onClick={() => setDraft(String(Math.min(MAX_COUNT, base + step)))}>
            <PlusIcon />
          </Button>
        </div>
        {valid ? null : <FieldError>Enter a whole number from 0 to {MAX_COUNT}.</FieldError>}
      </Field>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="secondary" onClick={() => setDraft(String(goal))}>
          Full target ({goal})
        </Button>
        <Button type="button" variant="secondary" onClick={() => setDraft("0")}>
          Reset
        </Button>
      </div>
      <Button type="submit" size="lg" disabled={!valid}>
        Save
      </Button>
    </form>
  );
}

export function CountDialog({
  habit,
  value,
  open,
  onOpenChange,
  onSave,
  returnFocus,
}: {
  returnFocus: RefObject<HTMLButtonElement | null>;
  habit: Habit;
  value: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (value: number) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent finalFocus={returnFocus}>
        <DialogHeader>
          <DialogTitle className="break-words">{habit.name}</DialogTitle>
          <DialogDescription>
            Target: {goalOf(habit)}
            {habit.unit ? ` ${habit.unit}` : ""} a day
          </DialogDescription>
        </DialogHeader>
        <CountForm
          habit={habit}
          initial={value}
          onSave={(next) => {
            onSave(next);
            onOpenChange(false);
          }}
        />
      </DialogContent>
    </Dialog>
  );
}
