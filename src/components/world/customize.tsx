"use client";

import { useId, useState, useTransition, type FormEvent, type ReactNode } from "react";
import { LockIcon, ShirtIcon } from "lucide-react";
import { toast } from "sonner";
import { TextField, focusRing } from "@/components/habits/form-controls";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { FieldGroup, FieldLegend, FieldSet } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { Companion, Scene } from "@/components/world/art";
import { saveWorld } from "@/lib/habits/actions";
import { ACCESSORIES, COMPANIONS, FORMS, MAX_COMPANION_NAME, SKIES, companionName, unlockLabel, type RegionId, type WorldPrefs } from "@/lib/habits/world";
import { cn } from "@/lib/utils";

type Props = { prefs: WorldPrefs; form: number; unlocked: string[]; region: RegionId };

function Option({ name, checked, locked, onSelect, label, note, art }: { name: string; checked: boolean; locked?: boolean; onSelect: () => void; label: string; note?: string; art?: ReactNode }) {
  return (
    <label
      className={cn(
        "flex min-h-11 min-w-0 flex-col items-center justify-center gap-1 rounded-2xl border px-2 py-2.5 text-center transition-colors select-none",
        focusRing,
        locked ? "cursor-not-allowed border-dashed" : "cursor-pointer",
        checked ? "border-foreground bg-foreground/6 ring-1 ring-foreground ring-inset" : !locked && "hover:bg-muted",
      )}
    >
      <input type="radio" className="sr-only" name={name} checked={checked} disabled={locked} onChange={onSelect} />
      {art ? <span className={cn("flex h-12 max-w-full items-end justify-center", locked && "opacity-40 grayscale")}>{art}</span> : null}
      <span className="flex items-center gap-1 text-[13px] leading-4 font-medium">
        {locked ? <LockIcon aria-hidden className="size-3 shrink-0 text-muted-foreground" /> : null}
        {label}
      </span>
      {note ? <span className="text-xs leading-4 text-muted-foreground">{locked ? <span className="sr-only">Locked. Needs </span> : null}{note}</span> : null}
    </label>
  );
}

function Form({ prefs, form, unlocked, region, onDone }: Props & { onDone: () => void }) {
  const id = useId();
  const [draft, setDraft] = useState(prefs);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const set = (patch: Partial<WorldPrefs>) => setDraft((d) => ({ ...d, ...patch }));

  function submit(event: FormEvent) {
    event.preventDefault();
    setError(undefined);
    startTransition(async () => {
      try {
        const result = await saveWorld(draft);
        if (!result.ok) return setError(result.error ?? Object.values(result.fieldErrors ?? {})[0]?.[0] ?? "Couldn't save that. Try again.");
        toast.success(`${companionName({ ...draft, name: draft.name.trim() })} is ready`, { id: "world-saved" });
        onDone();
      } catch {
        setError("Couldn't save that. Check your connection and try again.");
      }
    });
  }

  return (
    <form onSubmit={submit} noValidate className="flex min-w-0 flex-col gap-5">
      <Scene region={region} sky={draft.sky} kind={draft.companion} form={form} accessory={draft.accessory} className="h-44 rounded-2xl" />
      <FieldGroup className="gap-5">
        <FieldSet className="gap-1">
          <FieldLegend variant="label">Companion</FieldLegend>
          <div className="grid grid-cols-3 gap-2">
            {COMPANIONS.map((c) => (
              <Option key={c.id} name={`${id}-c`} checked={draft.companion === c.id} onSelect={() => set({ companion: c.id })} label={c.name} note={c.kind} art={<Companion kind={c.id} form={form} className="h-12" />} />
            ))}
          </div>
        </FieldSet>
        <TextField label="Name (optional)" maxLength={MAX_COMPANION_NAME} placeholder={companionName({ companion: draft.companion, name: "" })} value={draft.name} onChange={(e) => set({ name: e.target.value })} />
        <FieldSet className="gap-1">
          <FieldLegend variant="label">Accessory</FieldLegend>
          <div className="grid grid-cols-3 gap-2">
            <Option name={`${id}-a`} checked={!draft.accessory} onSelect={() => set({ accessory: null })} label="None" art={<Companion kind={draft.companion} form={form} className="h-12" />} />
            {ACCESSORIES.map((a) => {
              const locked = !unlocked.includes(a.id);
              return (
                <Option key={a.id} name={`${id}-a`} locked={locked} checked={draft.accessory === a.id} onSelect={() => set({ accessory: a.id })} label={a.name} note={locked ? unlockLabel(a.unlock) : undefined} art={<Companion kind={draft.companion} form={form} accessory={a.id} className="h-12" />} />
              );
            })}
          </div>
        </FieldSet>
        <FieldSet className="gap-1">
          <FieldLegend variant="label">Sky</FieldLegend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {SKIES.map((s) => {
              const locked = !unlocked.includes(s.id);
              return <Option key={s.id} name={`${id}-s`} locked={locked} checked={draft.sky === s.id} onSelect={() => set({ sky: s.id })} label={s.name} note={locked ? unlockLabel(s.unlock) : undefined} art={<Scene region={region} sky={s.id} kind={draft.companion} form={form} accessory={draft.accessory} className="h-12 w-24 rounded-lg" />} />;
            })}
          </div>
        </FieldSet>
        <div>
          <p className="text-sm font-medium">How {companionName({ ...draft, name: draft.name.trim() })} grows</p>
          <ol className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-6">
            {FORMS.map((f, i) => (
              <li key={f.name} aria-current={i === form ? "step" : undefined} className="flex flex-col items-center text-center">
                <Companion kind={draft.companion} form={i} className={cn("h-12", i > form && "opacity-35 grayscale")} />
                <span className={cn("mt-1.5 text-xs", i === form ? "font-semibold" : "text-muted-foreground")}>{f.name}</span>
                <span className="text-xs text-muted-foreground tabular-nums">Level {f.at}</span>
              </li>
            ))}
          </ol>
        </div>
      </FieldGroup>
      <div className="sticky -bottom-5 -mx-5 -mb-5 flex flex-col gap-3 border-t bg-popover px-5 py-4 sm:-bottom-6 sm:-mx-6 sm:-mb-6 sm:px-6">
        {error ? (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}
        <Button type="submit" size="lg" className="w-full" disabled={pending}>
          {pending ? <Spinner data-icon="inline-start" /> : null}
          {pending ? "Saving" : "Save"}
        </Button>
      </div>
    </form>
  );
}

export function CustomizeDialog(props: Props) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="outline" className="h-10" />}>
        <ShirtIcon data-icon="inline-start" />
        Customize
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Your companion</DialogTitle>
          <DialogDescription>Levels and achievements unlock new things to wear and new skies.</DialogDescription>
        </DialogHeader>
        <Form {...props} onDone={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}
