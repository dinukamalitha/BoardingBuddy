import { cn } from "@/lib/utils";

/** Friendly illustration + one sentence + one action. */
export function EmptyState({
  title,
  description,
  action,
  className,
  illustration = "rooms",
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
  illustration?: "rooms" | "reviews" | "inbox";
}) {
  return (
    <div className={cn("flex flex-col items-center gap-3 rounded-lg border border-dashed bg-card px-6 py-12 text-center", className)}>
      <EmptyIllustration kind={illustration} />
      <h2 className="font-heading text-lg font-semibold">{title}</h2>
      {description ? <p className="max-w-md text-muted-foreground">{description}</p> : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}

function EmptyIllustration({ kind }: { kind: "rooms" | "reviews" | "inbox" }) {
  return (
    <svg viewBox="0 0 120 80" className="h-20 w-32" aria-hidden>
      <ellipse cx="60" cy="72" rx="44" ry="5" className="fill-muted" />
      {kind === "rooms" && (
        <>
          <circle cx="60" cy="40" r="30" className="fill-primary/10 stroke-primary" strokeDasharray="4 4" strokeWidth="1.5" />
          <path d="M60 22 72 32v6c0 7-6 12-12 16-6-4-12-9-12-16v-6Z" className="fill-primary" />
          <rect x="57" y="32" width="6" height="8" rx="3" className="fill-brand-amber" />
          <path d="M90 58l6-10 6 10Z" className="fill-slate-400" />
        </>
      )}
      {kind === "reviews" && (
        <>
          <rect x="28" y="18" width="64" height="44" rx="8" className="fill-card stroke-border" strokeWidth="2" />
          <path d="M40 34l3 6 6 1-4.5 4 1 6-5.5-3-5.5 3 1-6L31 41l6-1Z" className="fill-brand-amber" />
          <rect x="56" y="32" width="26" height="4" rx="2" className="fill-muted-foreground/40" />
          <rect x="56" y="42" width="18" height="4" rx="2" className="fill-muted-foreground/30" />
        </>
      )}
      {kind === "inbox" && (
        <>
          <rect x="30" y="24" width="60" height="40" rx="8" className="fill-card stroke-border" strokeWidth="2" />
          <path d="M30 46h18l4 6h16l4-6h18" className="fill-none stroke-primary" strokeWidth="2" />
          <path d="M54 32l4 4 8-8" className="fill-none stroke-success" strokeWidth="3" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}
