"use client";

import { Activity, Inbox, ShieldCheck, ShieldOff, TriangleAlert } from "lucide-react";
import { useModerationHealth } from "@/hooks/use-api";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";

const CIRCUIT = {
  CLOSED: { label: "AI checks running", icon: ShieldCheck, tone: "text-success" },
  HALF_OPEN: { label: "AI provider recovering", icon: Activity, tone: "text-warning" },
  OPEN: { label: "AI provider paused. Reviews wait as pending", icon: ShieldOff, tone: "text-destructive" },
} as const;

export function ModerationHealthStrip() {
  const h = useModerationHealth();
  if (h.isPending) return <Skeleton className="h-20" />;
  if (h.error) return null;
  const c = CIRCUIT[h.data.circuitState];
  const stats = [
    { label: "Pending reviews", value: h.data.pendingCount, icon: Inbox },
    { label: "Consumer lag", value: h.data.consumerLag, icon: Activity },
    { label: "Dead letters", value: h.data.deadLetterCount, icon: TriangleAlert, warn: h.data.deadLetterCount > 0 },
  ];
  return (
    <section aria-label="Moderation health" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <div className="flex items-center gap-3 rounded-lg border bg-card p-4 shadow-sm">
        <c.icon className={cn("size-6", c.tone)} strokeWidth={1.5} aria-hidden />
        <div>
          <p className="text-sm text-muted-foreground">Circuit {h.data.circuitState.toLowerCase().replace("_", "-")}</p>
          <p className="font-semibold">{c.label}</p>
        </div>
      </div>
      {stats.map((s) => (
        <div key={s.label} className="flex items-center gap-3 rounded-lg border bg-card p-4 shadow-sm">
          <s.icon className={cn("size-6 text-muted-foreground", s.warn && "text-warning")} strokeWidth={1.5} aria-hidden />
          <div>
            <p className="text-sm text-muted-foreground">{s.label}</p>
            <p className="font-heading text-2xl font-bold tabular-nums">{s.value}</p>
          </div>
        </div>
      ))}
    </section>
  );
}
