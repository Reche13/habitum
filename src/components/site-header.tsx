import Link from "next/link";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { buttonVariants } from "@/components/ui/button";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

const links = [
  { href: "#how-it-works", label: "How it works" },
  { href: "#features", label: "Features" },
  { href: "#faq", label: "FAQ" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 bg-background/90 backdrop-blur-md">
      <div className="mx-auto grid h-[68px] max-w-[1280px] grid-cols-[1fr_auto] items-center px-5 sm:px-8 md:grid-cols-[1fr_auto_1fr]">
        <Logo />
        <nav aria-label="Main" className="hidden items-center gap-6 md:flex lg:gap-9">
          {links.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-[15px] font-medium transition-opacity duration-200 hover:opacity-60"
            >
              {link.label}
            </a>
          ))}
        </nav>
        <div className="flex items-center justify-end gap-1 sm:gap-2">
          <ThemeToggle />
          <Link href={routes.login} className={cn(buttonVariants({ variant: "ghost" }), "px-3")}>
            Sign in
          </Link>
          <Link href={routes.signup} className={cn(buttonVariants(), "hidden sm:inline-flex")}>
            Get started
          </Link>
        </div>
      </div>
    </header>
  );
}
