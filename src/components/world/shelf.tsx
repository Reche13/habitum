"use client";

import { useId, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";

const SHOWN = 6;

export function Shelf({ items }: { items: ReactNode[] }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  return (
    <>
      <ul id={id} className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {open ? items : items.slice(0, SHOWN)}
      </ul>
      {items.length > SHOWN ? (
        <Button variant="outline" className="h-10 self-center" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
          {open ? "Show fewer" : `Show all ${items.length}`}
        </Button>
      ) : null}
    </>
  );
}
