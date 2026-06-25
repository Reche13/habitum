import Link from "next/link";
import { routes } from "@/lib/routes";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className}>
      <rect x="2" y="13" width="9" height="9" rx="3" className="fill-leaf" />
      <rect x="2" y="2" width="9" height="9" rx="3" className="fill-leaf" opacity="0.55" />
      <rect x="13" y="13" width="9" height="9" rx="3" className="fill-leaf" opacity="0.8" />
      <rect x="14" y="3" width="7" height="7" rx="2.2" fill="none" strokeWidth="2" className="stroke-leaf" />
    </svg>
  );
}

export function Logo({ href = routes.home }: { href?: string }) {
  return (
    <Link
      href={href}
      className="inline-flex w-fit items-center gap-2 rounded-md text-[19px] font-medium tracking-[-0.03em] outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <LogoMark className="size-6" />
      Habitum
    </Link>
  );
}
