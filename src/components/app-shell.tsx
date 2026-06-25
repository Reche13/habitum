import type { ReactNode } from "react";
import Link from "next/link";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

const nav = [
  { href: routes.today, label: "Today" },
  { href: routes.progress, label: "Progress" },
  { href: routes.world, label: "World" },
  { href: routes.settings, label: "Settings" },
];

export function AppShell({
  title,
  description,
  current,
  narrow = false,
  back,
  children,
}: {
  back?: ReactNode;
  title: ReactNode;
  description: ReactNode;
  current: string;
  narrow?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-1 flex-col">
      <header className="border-b border-foreground/8">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-4 px-5 sm:px-8 md:grid md:grid-cols-[1fr_auto_1fr]">
          <div className="flex h-[68px] items-center">
            <Logo href={routes.today} />
          </div>
          <nav
            aria-label="App"
            className="order-last -mx-3 flex w-[calc(100%+1.5rem)] gap-1 overflow-x-auto pb-3 md:order-none md:mx-0 md:w-auto md:pb-0"
          >
            {nav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={item.href === current ? "page" : undefined}
                className={cn(
                  "rounded-full px-3 py-1.5 sm:px-3.5 text-sm font-medium transition-colors",
                  item.href === current
                    ? "bg-foreground/7 text-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="-mr-3 flex items-center justify-end gap-1">
            <ThemeToggle />
            <SignOutButton />
          </div>
        </div>
      </header>
      <main className={cn("mx-auto flex w-full flex-1 flex-col gap-8 px-5 py-10 sm:px-8 sm:py-14", narrow ? "max-w-[640px]" : "max-w-5xl")}>
        <div className="flex flex-col gap-3">
          {back}
          <h1 className="font-heading text-5xl leading-none tracking-[-0.02em] break-words text-balance sm:text-6xl">{title}</h1>
          <div className="max-w-xl text-base break-words text-muted-foreground">{description}</div>
        </div>
        {children}
      </main>
    </div>
  );
}
