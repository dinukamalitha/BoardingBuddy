import { formatMoney } from "@/lib/format";
import type { Money } from "@/lib/api/types";
import { cn } from "@/lib/utils";

/** Price in body-strong with "/ month". */
export function Price({ money, className, size = "base" }: { money: Money; className?: string; size?: "base" | "lg" }) {
  return (
    <span className={cn("tabular-nums", className)}>
      <span className={cn("font-semibold text-foreground", size === "lg" && "font-heading text-h3 font-bold")}>{formatMoney(money)}</span>
      <span className="text-sm text-muted-foreground"> / month</span>
    </span>
  );
}
