"use client";

import { useId, useState, useSyncExternalStore, useTransition, type FormEvent } from "react";
import { unstable_rethrow } from "next/navigation";
import { MoonIcon, SunIcon } from "lucide-react";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import { TextField, focusRing } from "@/components/habits/form-controls";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Combobox, ComboboxContent, ComboboxEmpty, ComboboxInput, ComboboxItem, ComboboxList } from "@/components/ui/combobox";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { dateLabelFor, localDateIn } from "@/lib/habits/model";
import { deleteAccount, saveProfile } from "@/lib/settings/actions";
import { canonicalZone, matchesZone, zoneLabel, type ZoneOption } from "@/lib/settings/timezones";
import { cn } from "@/lib/utils";
import { DELETE_CONFIRMATION, profileSchema } from "@/lib/validations/settings";

const OFFLINE = "Check your connection and try again.";
const noop = () => () => {};

function useDeviceZone() {
  return useSyncExternalStore(noop, () => canonicalZone(Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"), () => null);
}

export function ProfileForm({ name: savedName, timezone: savedZone, today, zones }: { name: string; timezone: string | null; today: string | null; zones: ZoneOption[] }) {
  const id = useId();
  const device = useDeviceZone();
  const [name, setName] = useState(savedName);
  const [picked, setPicked] = useState<string | null>(savedZone);
  const [errors, setErrors] = useState<Record<string, string[] | undefined>>({});
  const [formError, setFormError] = useState<string>();
  const [pending, startTransition] = useTransition();

  const zone = picked ?? device;
  const option = zones.find((z) => z.value === zone) ?? null;
  const dirty = name.trim() !== savedName || (zone !== null && zone !== savedZone);
  const newDay = zone && savedZone && zone !== savedZone ? localDateIn(zone, new Date()) : null;

  function submit(event: FormEvent) {
    event.preventDefault();
    setFormError(undefined);
    const input = { name, timezone: zone ?? "" };
    const parsed = profileSchema.safeParse(input);
    if (!parsed.success) return setErrors(parsed.error.flatten().fieldErrors);
    setErrors({});
    startTransition(async () => {
      try {
        const result = await saveProfile(input);
        if (result.ok) {
          setName(parsed.data.name);
          setPicked(parsed.data.timezone);
          toast.success("Settings saved", { id: "settings-saved" });
          return;
        }
        setErrors(result.fieldErrors ?? {});
        setFormError(result.error);
      } catch {
        setFormError(`Couldn't save your settings. ${OFFLINE}`);
      }
    });
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5 rounded-[20px] border bg-card p-5">
      <FieldGroup className="gap-5">
        <TextField label="Name" autoComplete="given-name" maxLength={60} value={name} onChange={(e) => {
            setName(e.target.value);
            setErrors({});
          }} error={errors.name?.[0]} hint="Shown in your greeting on Today." />
        <Field data-invalid={Boolean(errors.timezone) || undefined}>
          <FieldLabel htmlFor={id}>Timezone</FieldLabel>
          <Combobox
            items={zones}
            value={option}
            onValueChange={(next: ZoneOption | null) => next && setPicked(next.value)}
            itemToStringLabel={(z: ZoneOption) => z.label}
            isItemEqualToValue={(a: ZoneOption, b: ZoneOption) => a.value === b.value}
            filter={matchesZone}
            autoHighlight
          >
            <ComboboxInput id={id} className="h-11" placeholder="Search for a city" aria-describedby={`${id}-note`} aria-invalid={Boolean(errors.timezone) || undefined} onFocus={(e) => e.currentTarget.select()} />
            <ComboboxContent>
              <ComboboxEmpty>No timezone matches that.</ComboboxEmpty>
              <ComboboxList>
                {(z: ZoneOption) => (
                  <ComboboxItem key={z.value} value={z}>
                    <span className="min-w-0 flex-1 truncate">{z.label}</span>
                    <span className="shrink-0 text-muted-foreground tabular-nums">{z.offset}</span>
                  </ComboboxItem>
                )}
              </ComboboxList>
            </ComboboxContent>
          </Combobox>
          {errors.timezone?.[0] ? (
            <FieldError id={`${id}-note`}>{errors.timezone[0]}</FieldError>
          ) : (
            <FieldDescription id={`${id}-note`}>
              {option ? `${option.offset}. ` : ""}This decides when your day starts.
            </FieldDescription>
          )}
          {device && zone !== device && zones.some((z) => z.value === device) ? (
            <div>
              <Button type="button" variant="link" className="h-auto px-0 py-1 text-left whitespace-normal underline underline-offset-4" onClick={() => setPicked(device)}>
                Use this device&apos;s timezone ({zoneLabel(device).split(",")[0]})
              </Button>
            </div>
          ) : null}
          {newDay ? (
            <p role="status" className="rounded-xl bg-foreground/5 px-3.5 py-2.5 text-sm text-muted-foreground">
              {newDay !== today ? `After saving, today will be ${dateLabelFor(newDay)}. ` : ""}Past check-ins keep their dates.
            </p>
          ) : null}
        </Field>
      </FieldGroup>
      {formError ? (
        <Alert variant="destructive">
          <AlertDescription>{formError}</AlertDescription>
        </Alert>
      ) : null}
      <Button type="submit" className="h-10 self-start" disabled={pending || !dirty}>
        {pending ? <Spinner data-icon="inline-start" /> : null}
        {pending ? "Saving" : "Save changes"}
      </Button>
    </form>
  );
}

const themes = [
  { value: "light", label: "Light", icon: SunIcon },
  { value: "dark", label: "Dark", icon: MoonIcon },
];

export function ThemeChoice() {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  return (
    <div role="radiogroup" aria-labelledby="theme-label" className="flex gap-2">
      {themes.map(({ value, label, icon: Icon }) => (
        <label
          key={value}
          className={cn(
            "flex h-10 cursor-pointer items-center gap-2 rounded-full border px-4 text-sm font-medium text-muted-foreground transition-colors select-none hover:bg-muted hover:text-foreground",
            "has-checked:border-foreground has-checked:bg-foreground/8 has-checked:text-foreground has-checked:ring-1 has-checked:ring-foreground has-checked:ring-inset",
            focusRing,
          )}
        >
          <input type="radio" className="sr-only" name="theme" checked={mounted && resolvedTheme === value} onChange={() => setTheme(value)} />
          <Icon aria-hidden className="size-4" />
          {label}
        </label>
      ))}
    </div>
  );
}

function DeleteForm({ onCancel }: { onCancel: () => void }) {
  const [text, setText] = useState("");
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const confirmed = text.trim().toLowerCase() === DELETE_CONFIRMATION;

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!confirmed) return;
    setError(undefined);
    startTransition(async () => {
      try {
        const result = await deleteAccount(text);
        if (result && !result.ok) setError(result.error);
      } catch (e) {
        unstable_rethrow(e);
        setError(`Couldn't delete your account. ${OFFLINE}`);
      }
    });
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <TextField label={`Type “${DELETE_CONFIRMATION}” to confirm`} value={text} onChange={(e) => setText(e.target.value)} autoCapitalize="none" spellCheck={false} />
      {error ? (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}
      <div className="flex flex-col gap-2">
        <Button type="submit" variant="destructive" size="lg" disabled={!confirmed || pending}>
          {pending ? <Spinner data-icon="inline-start" /> : null}
          {pending ? "Deleting" : "Delete my account"}
        </Button>
        <Button type="button" variant="ghost" size="lg" disabled={pending} onClick={onCancel}>Keep my account</Button>
      </div>
    </form>
  );
}

export function DeleteAccount() {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="destructive" className="h-10" />}>Delete account</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete your account?</DialogTitle>
          <DialogDescription>This permanently removes your habits, check-ins, goals and everything in your world. It can&apos;t be undone.</DialogDescription>
        </DialogHeader>
        <DeleteForm onCancel={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}
