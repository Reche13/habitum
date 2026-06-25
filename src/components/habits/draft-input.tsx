"use client";

import { createContext, useContext, useId, useState, useTransition, type ReactNode } from "react";
import { ArrowUpIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { MAX_SENTENCE, MIN_SENTENCE, type HabitDraft } from "@/lib/habits/draft";
import { draftHabit } from "@/lib/habits/draft-actions";

const DraftEnabled = createContext(false);

export function DraftProvider({ enabled, children }: { enabled: boolean; children: ReactNode }) {
  return <DraftEnabled value={enabled}>{children}</DraftEnabled>;
}

export function DraftInput({ onDraft }: { onDraft: (draft: HabitDraft) => void }) {
  const enabled = useContext(DraftEnabled);
  const id = useId();
  const [sentence, setSentence] = useState("");
  const [note, setNote] = useState<string>();
  const [pending, startTransition] = useTransition();
  if (!enabled) return null;
  const ready = sentence.trim().length >= MIN_SENTENCE && !pending;

  function draft() {
    if (!ready) return;
    setNote(undefined);
    startTransition(async () => {
      try {
        const result = await draftHabit(sentence);
        if (result.ok) {
          onDraft(result.draft);
          setNote("Filled in below. Check it before adding.");
        } else setNote(result.message);
      } catch {
        setNote("Couldn't reach the server. You can fill in the form below.");
      }
    });
  }

  return (
    <div className="flex flex-col gap-2 border-b pb-4">
      <label htmlFor={id} className="text-sm leading-none font-medium">Describe it in a sentence</label>
      <div className="relative">
        <Input
          id={id}
          autoComplete="off"
          enterKeyHint="go"
          maxLength={MAX_SENTENCE}
          placeholder="Read 20 pages after dinner"
          className="h-12 rounded-full pr-13 pl-4"
          value={sentence}
          readOnly={pending}
          aria-describedby={`${id}-note`}
          onChange={(e) => setSentence(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.nativeEvent.isComposing) {
              e.preventDefault();
              draft();
            }
          }}
        />
        <Button type="button" variant="secondary" size="icon-lg" className="absolute top-1.5 right-1.5 rounded-full" aria-label="Fill in the form" disabled={!ready} onClick={draft}>
          {pending ? <Spinner /> : <ArrowUpIcon />}
        </Button>
      </div>
      <p id={`${id}-note`} role="status" className="text-sm text-muted-foreground">
        {pending ? "Drafting…" : (note ?? "Optional. AI fills in the form for you.")}
      </p>
    </div>
  );
}
