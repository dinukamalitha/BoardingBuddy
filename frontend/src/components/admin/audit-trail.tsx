"use client";

import * as React from "react";
import Link from "next/link";
import { Bot, UserCheck } from "lucide-react";
import type { ModerationRecord, ReviewStatus } from "@/lib/api/types";
import { formatDate, formatRelative } from "@/lib/format";
import { useModerationRecords } from "@/hooks/use-api";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ReviewStatusBadge } from "@/components/listing/badges";
import { Stars } from "@/components/listing/rating";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { PageHeader } from "@/components/shared/page-header";
import { PaginationControls } from "@/components/shared/pagination-controls";

export function AuditTrail() {
  const [status, setStatus] = React.useState<ReviewStatus | "ALL">("ALL");
  const [from, setFrom] = React.useState("");
  const [to, setTo] = React.useState("");
  const [page, setPage] = React.useState(0);
  const [open, setOpen] = React.useState<ModerationRecord | null>(null);
  const records = useModerationRecords({ status: status === "ALL" ? undefined : status, from: from || undefined, to: to || undefined, page, size: 15 });

  return (
    <div className="space-y-6">
      <PageHeader title="Audit trail" description="Every AI verdict and human decision, newest first." />
      <div className="flex flex-wrap items-end gap-3">
        <div className="grid gap-1.5">
          <Label htmlFor="f-status">Status</Label>
          <Select
            value={status}
            onValueChange={(v) => {
              setStatus(v as ReviewStatus | "ALL");
              setPage(0);
            }}
          >
            <SelectTrigger id="f-status" className="w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All statuses</SelectItem>
              <SelectItem value="APPROVED">Approved</SelectItem>
              <SelectItem value="FLAGGED">Flagged</SelectItem>
              <SelectItem value="REJECTED">Rejected</SelectItem>
              <SelectItem value="PENDING">Pending</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="f-from">From</Label>
          <Input id="f-from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="w-44" />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="f-to">To</Label>
          <Input id="f-to" type="date" value={to} onChange={(e) => setTo(e.target.value)} className="w-44" />
        </div>
      </div>

      {records.error ? (
        <ErrorState error={records.error} onRetry={() => records.refetch()} />
      ) : records.isPending ? (
        <Skeleton className="h-96" />
      ) : records.data.items.length === 0 ? (
        <EmptyState illustration="inbox" title="No records match" description="Try a wider date range or another status." />
      ) : (
        <div className="rounded-lg border bg-card shadow-sm">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Review</TableHead>
                <TableHead>Rating</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Decided by</TableHead>
                <TableHead>When</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {records.data.items.map((r) => (
                <TableRow key={r.reviewId} className="cursor-pointer" onClick={() => setOpen(r)}>
                  <TableCell className="max-w-md">
                    <button type="button" className="line-clamp-2 text-left hover:underline focus-visible:underline focus-visible:outline-none" onClick={() => setOpen(r)}>
                      {r.reviewText}
                    </button>
                  </TableCell>
                  <TableCell>
                    <Stars value={r.rating} />
                  </TableCell>
                  <TableCell>
                    <ReviewStatusBadge status={r.status} admin />
                  </TableCell>
                  <TableCell>
                    {r.humanDecision ? (
                      <span className="inline-flex items-center gap-1">
                        <UserCheck className="size-4" aria-hidden /> Admin
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-muted-foreground">
                        <Bot className="size-4" aria-hidden /> AI
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-muted-foreground">{formatRelative(r.humanDecision?.decidedAt ?? r.aiVerdict.evaluatedAt)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
      {records.data ? <PaginationControls page={page} totalPages={records.data.totalPages} totalItems={records.data.totalItems} label="records" onPageChange={setPage} /> : null}

      <Dialog open={!!open} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent className="sm:max-w-2xl">
          {open ? (
            <>
              <DialogHeader>
                <DialogTitle>Moderation record</DialogTitle>
                <DialogDescription className="font-mono text-xs">{open.reviewId}</DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <Stars value={open.rating} /> <ReviewStatusBadge status={open.status} admin />
                </div>
                <blockquote className="border-l-4 border-muted pl-3">{open.reviewText}</blockquote>
                <ol className="space-y-3 border-l pl-4">
                  <li>
                    <p className="font-semibold">
                      AI verdict: {open.aiVerdict.status.toLowerCase()} ({Math.round(open.aiVerdict.confidence * 100)}%)
                    </p>
                    <p className="text-sm text-muted-foreground">{open.aiVerdict.reason}</p>
                    <p className="font-mono text-xs text-muted-foreground">
                      {open.aiVerdict.model} · prompt {open.aiVerdict.promptVersion} · {open.attempts} attempt{open.attempts === 1 ? "" : "s"} · {formatDate(open.aiVerdict.evaluatedAt)}
                    </p>
                  </li>
                  {open.humanDecision ? (
                    <li>
                      <p className="font-semibold">Admin decision: {open.humanDecision.decision === "APPROVE" ? "approved" : "rejected"}</p>
                      {open.humanDecision.note ? <p className="text-sm text-muted-foreground">{open.humanDecision.note}</p> : null}
                      <p className="font-mono text-xs text-muted-foreground">
                        {open.humanDecision.decidedBy.slice(0, 8)} · {formatDate(open.humanDecision.decidedAt)}
                      </p>
                    </li>
                  ) : null}
                </ol>
                <Link href={`/listings/${open.listingId}`} className="text-sm font-medium text-primary hover:underline">
                  Open listing
                </Link>
              </div>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
