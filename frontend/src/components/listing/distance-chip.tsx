import { MapPin } from "lucide-react";
import { formatWalk } from "@/lib/format";
import { cn } from "@/lib/utils";

/** "850m · 11 min walk" on a teal tint, with the MapPin icon. */
export function DistanceChip({
  distanceM,
  walkMinutes,
  className,
  suffix,
}: {
  distanceM: number;
  walkMinutes: number;
  className?: string;
  /** e.g. "from University of Colombo" for screen readers and detail pages */
  suffix?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-1 text-sm font-medium text-teal-900 tabular-nums dark:text-secondary-foreground",
        className,
      )}
    >
      <MapPin className="size-4" strokeWidth={1.5} aria-hidden />
      {formatWalk(distanceM, walkMinutes)}
      {suffix ? <span className="sr-only"> {suffix}</span> : null}
    </span>
  );
}
