"use client";

import { useTransition } from "react";
import { ArchiveIcon, ArchiveRestoreIcon, PencilIcon } from "lucide-react";
import { toast } from "sonner";
import { EditHabitDialog } from "@/components/habits/habit-dialog";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { archiveHabit, type ChangeHabitResult } from "@/lib/habits/actions";
import type { Habit } from "@/lib/habits/model";

async function setArchived({ id, name }: Pick<Habit, "id" | "name">, archived: boolean, undoable = true) {
  let result: ChangeHabitResult;
  try {
    result = await archiveHabit(id, archived);
  } catch {
    result = { ok: false, error: "Couldn't update that habit. Check your connection and try again." };
  }
  if (!result.ok) {
    toast.error(result.error, { id: `archive-${id}` });
    return;
  }
  toast.success(`${name} ${archived ? "archived" : "restored"}`, {
    id: `archive-${id}`,
    action: undoable ? { label: "Undo", onClick: () => void setArchived({ id, name }, !archived, false) } : undefined,
  });
}

export function ArchiveButton({ habit, archived, compact = false }: { habit: Pick<Habit, "id" | "name">; archived: boolean; compact?: boolean }) {
  const [pending, startTransition] = useTransition();
  const Icon = archived ? ArchiveRestoreIcon : ArchiveIcon;
  const label = archived ? "Restore" : "Archive";
  return (
    <Button
      variant={compact ? "outline" : archived ? "default" : "ghost"}
      className="h-10"
      disabled={pending}
      focusableWhenDisabled
      aria-label={compact ? `${label} ${habit.name}` : undefined}
      onClick={() => startTransition(() => setArchived(habit, !archived))}
    >
      {pending ? <Spinner data-icon="inline-start" /> : <Icon data-icon="inline-start" />}
      {label}
    </Button>
  );
}

export function HabitActions({ habit, archived }: { habit: Habit; archived: boolean }) {
  return (
    <div className="flex flex-wrap gap-2">
      {archived ? null : (
        <EditHabitDialog key="edit" habit={habit} trigger={<Button className="h-10" />}>
          <PencilIcon data-icon="inline-start" />
          Edit habit
        </EditHabitDialog>
      )}
      <ArchiveButton key="archive" habit={{ id: habit.id, name: habit.name }} archived={archived} />
    </div>
  );
}
