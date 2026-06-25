import { HabitBadge, habitIcons } from "@/components/habits/habit-visuals";
import type { Habit } from "@/lib/habits/model";

export function HabitMark({ habit, className }: { habit: Pick<Habit, "icon" | "tone">; className?: string }) {
  return <HabitBadge icon={habitIcons[habit.icon].icon} tone={habit.tone} className={className} />;
}
