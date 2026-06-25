import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

export function EmptyState({
  icon: Icon,
  title,
  text,
  children,
}: {
  icon: LucideIcon;
  title: string;
  text: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-5 rounded-[20px] border bg-card px-6 py-16 text-center">
      <span className="flex size-12 items-center justify-center rounded-2xl bg-leaf/14 text-leaf">
        <Icon aria-hidden className="size-6" strokeWidth={1.8} />
      </span>
      <div className="flex max-w-sm flex-col gap-1.5">
        <h2 className="text-lg font-semibold tracking-[-0.01em]">{title}</h2>
        <p className="text-[15px] leading-[22px] text-muted-foreground">{text}</p>
      </div>
      {children}
    </div>
  );
}
