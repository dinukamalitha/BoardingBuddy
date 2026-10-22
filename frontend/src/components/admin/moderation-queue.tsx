"use client";

import * as React from "react";
import Link from "next/link";
import { Check, ExternalLink, Loader2, RefreshCw, ShieldAlert, X } from "lucide-react";
import { toast } from "sonner";
import type { ModerationDecision, ModerationRecord } from "@/lib/api/types";
import { formatRelative } from "@/lib/format";
import { useModerationActions, useModerationQueue } from "@/hooks/use-api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { Stars } from "@/components/listing/rating";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { PageHeader } from "@/components/shared/page-header";
import { PaginationControls } from "@/components/shared/pagination-controls";
import { ModerationHealthStrip } from "./moderation-health";

export function ModerationQueue() {
  const [page, setPage] = React.useState(0);
  const queue = useModerationQueue({ page, size: 10 });
  const [deciding, setDeciding] = React.useState<{ record: ModerationRecord; decision: ModerationDecision } | null>(null);

  return (
    <div className="space-y-6">
      <PageHeader title="Flagged reviews" description="Reviews the AI wasn't sure about, oldest first. Students can't see these until you decide." />
      <ModerationHealthStrip />
      {queue.error ? (
        <ErrorState error={queue.error} onRetry={() => queue.refetch()} />
      ) : queue.isPending ? (
        <div className="space-y-3">
          <Skeleton className="h-48" />
          <Skeleton className="h-48" />
        </div>
      ) : queue.data.items.length === 0 ? (
        <EmptyState illustration="inbox" title="Nothing to review" description="The queue is clear. New flagged reviews will show up here automatically." />
      ) : (
        <>
          <ul className="space-y-4">
            {queue.data.items.map((r) => (
              <QueueItem key={r.reviewId} record={r} onDecide={(decision) => setDeciding({ record: r, decision })} />
            ))}
          </ul>
          <PaginationControls page={page} totalPages={queue.data.totalPages} totalItems={queue.data.totalItems} label="flagged" onPageChange={setPage} />
        </>
      )}
      <DecisionDialog key={deciding ? `${deciding.record.reviewId}-${deciding.decision}` : "none"} deciding={deciding} onClose={() => setDeciding(null)} />
    </div>
  );
}

function QueueItem({ record, onDecide }: { record: ModerationRecord; onDecide: (d: ModerationDecision) => void }) {
  const { recheck } = useModerationActions();
  const v = record.aiVerdict;
  return (
    <li className="overflow-hidden rounded-lg border bg-card shadow-sm">
      {/* Flagged: warning-coloured banner, admins only */}
      <div className="flex flex-wrap items-center gap-2 border-b border-warning/30 bg-warning/10 px-4 py-2 text-sm">
        <ShieldAlert className="size-4 text-warning" aria-hidden />
        <span className="font-semibold">Flagged</span>
        <span className="text-muted-foreground">· {v.reason}</span>
      </div>
      <div className="grid gap-4 p-4 md:grid-cols-[1fr_260px] md:p-6">
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Stars value={record.rating} />
            <span className="sr-only">{record.rating} out of 5</span>
          </div>
          <blockquote className="border-l-4 border-muted pl-3 leading-relaxed">{record.reviewText}</blockquote>
          <Link href={`/listings/${record.listingId}`} className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
            Open listing <ExternalLink className="size-3.5" aria-hidden />
          </Link>
        </div>
        <dl className="space-y-2 rounded-md bg-muted/60 p-3 text-sm">
          <div>
            <dt className="text-muted-foreground">Categories</dt>
            <dd className="mt-1 flex flex-wrap gap-1">
              {v.categories.length ? v.categories.map((c) => <Badge key={c} variant="warning">{c.replace(/_/g, " ").toLowerCase()}</Badge>) : "None"}
            </dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted-foreground">AI confidence</dt>
            <dd className="font-semibold tabular-nums">{Math.round(v.confidence * 100)}%</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Checked</dt>
            <dd>{formatRelative(v.evaluatedAt)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Model</dt>
            <dd className="font-mono text-xs">
              {v.model} · {v.promptVersion}
            </dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Review id</dt>
            <dd className="font-mono text-xs">{record.reviewId.slice(0, 8)}</dd>
          </div>
        </dl>
      </div>
      <div className="flex flex-wrap gap-2 border-t px-4 py-3">
        <Button size="sm" onClick={() => onDecide("APPROVE")}>
          <Check /> Approve
        </Button>
        <Button size="sm" variant="outline" className="border-destructive/40 text-destructive hover:bg-destructive/10" onClick={() => onDecide("REJECT")}>
          <X /> Reject
        </Button>
        <span className="flex-1" />
        <Button
          size="sm"
          variant="ghost"
          disabled={recheck.isPending}
          onClick={() => recheck.mutate(record.reviewId, { onSuccess: () => toast.success("Sent back to the AI for another check") })}
        >
          <RefreshCw /> Recheck with AI
        </Button>
      </div>
    </li>
  );
}

function DecisionDialog({ deciding, onClose }: { deciding: { record: ModerationRecord; decision: ModerationDecision } | null; onClose: () => void }) {
  const { decide } = useModerationActions();
  const [note, setNote] = React.useState("");
  const approve = deciding?.decision === "APPROVE";

  return (
    <Dialog open={!!deciding} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{approve ? "Approve this review?" : "Reject this review?"}</DialogTitle>
          <DialogDescription>
            {approve
              ? "It will go live and count toward the room's rating. The author and landlord are notified."
              : "It stays hidden. The author is told it doesn't meet our review guidelines."}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-2">
          <Label htmlFor="decision-note">Note for the audit trail {approve ? "(optional)" : ""}</Label>
          <Textarea id="decision-note" rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder={approve ? "Fair criticism, no personal data" : "Personal attack on the landlord's family"} />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant={approve ? "default" : "destructive"}
            disabled={decide.isPending || (!approve && note.trim().length < 3)}
            onClick={() =>
              deciding &&
              decide.mutate(
                { reviewId: deciding.record.reviewId, decision: deciding.decision, note: note.trim() || undefined },
                {
                  onSuccess: () => {
                    toast.success(approve ? "Review approved and live" : "Review rejected");
                    onClose();
                  },
                },
              )
            }
          >
            {decide.isPending ? <Loader2 className="animate-spin" /> : null}
            {approve ? "Approve review" : "Reject review"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
