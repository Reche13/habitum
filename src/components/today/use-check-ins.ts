"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { setCheckIn, type CheckInResult } from "@/lib/habits/actions";
import { deriveCheckIn, type CheckInInput, type CheckInState, type TodayHabit } from "@/lib/habits/model";

type Queue = { confirmed: CheckInState; desired: CheckInState };

/**
 * Optimistic check-ins. Each habit has at most one save in flight, and quick
 * taps collapse into a single follow-up save of the latest state.
 */
export function useCheckIns(habits: TodayHabit[], date: string) {
  const [local, setLocal] = useState<Record<string, CheckInState>>({});
  const [seen, setSeen] = useState(habits);
  const [pending, setPending] = useState<Record<string, boolean>>({});
  const queues = useRef(new Map<string, Queue>());

  // Fresh server data replaces local state, except for saves still in flight.
  if (seen !== habits) {
    setSeen(habits);
    setLocal((current) => Object.fromEntries(Object.entries(current).filter(([id]) => pending[id])));
  }

  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (queues.current.size > 0) event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);

  function show(id: string, state: CheckInState) {
    setLocal((current) => ({ ...current, [id]: state }));
  }

  async function flush(id: string, queue: Queue) {
    while (queue.desired !== queue.confirmed) {
      const sending = queue.desired;
      let result: CheckInResult;
      try {
        result = await setCheckIn({ habitId: id, date, value: sending.value, tiny: sending.tiny });
      } catch {
        result = { ok: false, error: "Couldn't save that check-in. Check your connection and try again." };
      }
      if (!result.ok) {
        show(id, queue.confirmed);
        toast.error(result.error, { id: "check-in-error" });
        break;
      }
      queue.confirmed = sending;
    }
    queues.current.delete(id);
    setPending((current) => ({ ...current, [id]: false }));
  }

  function stateOf(habit: TodayHabit) {
    return local[habit.id] ?? habit.checkIn;
  }

  function update(habit: TodayHabit, input: CheckInInput) {
    const next = deriveCheckIn(habit, input);
    show(habit.id, next);
    const queue = queues.current.get(habit.id);
    if (queue) {
      queue.desired = next;
      return;
    }
    const created = { confirmed: stateOf(habit), desired: next };
    queues.current.set(habit.id, created);
    setPending((current) => ({ ...current, [habit.id]: true }));
    void flush(habit.id, created);
  }

  return { stateOf, update };
}
