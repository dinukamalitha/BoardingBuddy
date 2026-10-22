import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * Logo direction from the brand guide: a rounded house whose base tapers into a
 * map pin, in Campus Teal with an amber door. No gradients, no shadows.
 * (A designer should redraw this as a final vector before launch.)
 */
export function LogoMark({ className, title }: { className?: string; title?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("size-8 shrink-0", className)} role={title ? "img" : undefined} aria-hidden={title ? undefined : true}>
      {title ? <title>{title}</title> : null}
      <path d="M16 2.5 28.5 12.6V16c0 6.3-6.2 11-12.5 14.5C9.7 27 3.5 22.3 3.5 16v-3.4Z" className="fill-primary" />
      <rect x="13" y="13.5" width="6" height="8" rx="3" className="fill-brand-amber" />
    </svg>
  );
}

export function Logo({ className, href = "/" }: { className?: string; href?: string }) {
  return (
    <Link
      href={href}
      className={cn("inline-flex min-h-11 items-center gap-2 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2", className)}
      aria-label="Boarding Buddy home"
    >
      <LogoMark />
      <span className="font-heading text-lg font-extrabold tracking-[-0.02em] text-slate-900 dark:text-white">Boarding Buddy</span>
    </Link>
  );
}
