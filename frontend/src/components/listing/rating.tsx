"use client";

import * as React from "react";
import { Star } from "lucide-react";
import { cn } from "@/lib/utils";
import { pluralize } from "@/lib/format";

/** Amber filled stars, slate outlines for empty. Supports halves visually by rounding. */
export function Stars({ value, className, size = "size-4" }: { value: number; className?: string; size?: string }) {
  const rounded = Math.round(value);
  return (
    <span className={cn("inline-flex items-center gap-0.5", className)} aria-hidden>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          strokeWidth={1.5}
          className={cn(size, i <= rounded ? "fill-brand-amber text-brand-amber" : "fill-transparent text-slate-400 dark:text-slate-500")}
        />
      ))}
    </span>
  );
}

/** Always shows the number ("4.3") and the count ("12 reviews"). */
export function RatingSummaryInline({
  average,
  count,
  className,
  compact = false,
}: {
  average: number | null;
  count: number;
  className?: string;
  compact?: boolean;
}) {
  if (!count || average === null) {
    return <span className={cn("text-sm text-muted-foreground", className)}>No reviews yet</span>;
  }
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-sm tabular-nums", className)}>
      <Stars value={average} className={compact ? "hidden sm:inline-flex" : undefined} />
      {compact ? <Star className="size-4 fill-brand-amber text-brand-amber sm:hidden" strokeWidth={1.5} aria-hidden /> : null}
      <span className="font-semibold">{average.toFixed(1)}</span>
      <span className="text-muted-foreground">({pluralize(count, "review")})</span>
      <span className="sr-only">out of 5</span>
    </span>
  );
}

/** Accessible 1–5 star picker (radio group semantics, arrow keys work). */
export function StarInput({
  value,
  onChange,
  id,
  invalid,
}: {
  value: number;
  onChange: (value: number) => void;
  id?: string;
  invalid?: boolean;
}) {
  const [hover, setHover] = React.useState(0);
  const labels = ["Terrible", "Poor", "Okay", "Good", "Excellent"];
  const shown = hover || value;
  return (
    <div className="flex items-center gap-3">
      <div
        id={id}
        role="radiogroup"
        aria-label="Your rating"
        aria-invalid={invalid}
        className="flex items-center"
        onMouseLeave={() => setHover(0)}
      >
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={value === n}
            aria-label={`${n} star${n > 1 ? "s" : ""}, ${labels[n - 1]}`}
            tabIndex={value === n || (!value && n === 1) ? 0 : -1}
            onClick={() => onChange(n)}
            onMouseEnter={() => setHover(n)}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight" || e.key === "ArrowUp") {
                e.preventDefault();
                onChange(Math.min(5, (value || 0) + 1));
              }
              if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
                e.preventDefault();
                onChange(Math.max(1, (value || 2) - 1));
              }
            }}
            className="inline-flex size-11 items-center justify-center rounded-md focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <Star
              strokeWidth={1.5}
              className={cn(
                "size-7 transition-colors",
                n <= shown ? "fill-brand-amber text-brand-amber" : "fill-transparent text-slate-400",
              )}
            />
          </button>
        ))}
      </div>
      <span className="text-sm text-muted-foreground" aria-live="polite">
        {shown ? labels[shown - 1] : "Choose a rating"}
      </span>
    </div>
  );
}
