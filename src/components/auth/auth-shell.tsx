import type { ReactNode } from "react";
import { Logo } from "@/components/logo";
import { PhotoTile } from "@/components/photo-tile";
import { TodayPreview } from "@/components/preview/today-preview";
import { ThemeToggle } from "@/components/theme-toggle";

export function AuthShell({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <div className="grid flex-1 lg:grid-cols-2">
      <main className="flex flex-col px-5 pb-10 sm:px-8">
        <div className="flex h-[68px] items-center justify-between">
          <Logo />
          <ThemeToggle />
        </div>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">
          <div className="mb-8 flex flex-col gap-3">
            <h1 className="font-heading text-5xl leading-none tracking-[-0.02em] text-balance">{title}</h1>
            <p className="text-base text-muted-foreground">{description}</p>
          </div>
          {children}
        </div>
      </main>

      <aside aria-label="Sample of the Today screen" className="hidden p-4 lg:block">
        <PhotoTile
          photo="blossom"
          preload
          sizes="900px"
          className="flex h-full items-center justify-center rounded-[36px] p-12"
        >
          <TodayPreview />
        </PhotoTile>
      </aside>
    </div>
  );
}
