"use client";

import { useId, type ComponentProps, type ReactNode } from "react";
import { Field, FieldDescription, FieldError, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export const focusRing = "has-focus-visible:ring-3 has-focus-visible:ring-ring/60";

export function Choices<T extends string | number>({
  legend,
  value,
  options,
  onChange,
}: {
  legend: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  const name = useId();
  return (
    <FieldSet className="gap-1">
      <FieldLegend variant="label">{legend}</FieldLegend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <label
            key={option.value}
            className={cn(
              "flex h-10 min-w-10 cursor-pointer items-center justify-center rounded-full border text-sm font-medium transition-colors select-none",
              typeof option.value === "number" ? "w-10" : "max-w-full px-3.5 sm:px-4",
              focusRing,
              option.value === value
                ? "border-foreground bg-foreground/8 ring-1 ring-foreground ring-inset"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            <input
              type="radio"
              className="sr-only"
              name={name}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
            />
            <span className="truncate">{option.label}</span>
          </label>
        ))}
      </div>
    </FieldSet>
  );
}

export function TextField({
  label,
  error,
  hint,
  ...props
}: ComponentProps<"input"> & { label: string; error?: string; hint?: ReactNode }) {
  const id = useId();
  return (
    <Field data-invalid={Boolean(error) || undefined}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input
        id={id}
        autoComplete="off"
        className="h-11"
        aria-invalid={Boolean(error) || undefined}
        aria-describedby={error || hint ? `${id}-note` : undefined}
        {...props}
      />
      {error ? (
        <FieldError id={`${id}-note`}>{error}</FieldError>
      ) : hint ? (
        <FieldDescription id={`${id}-note`}>{hint}</FieldDescription>
      ) : null}
    </Field>
  );
}
