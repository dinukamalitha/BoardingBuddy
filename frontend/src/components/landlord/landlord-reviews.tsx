"use client";

import { ShieldCheck } from "lucide-react";
import type { ReviewStatus } from "@/lib/api/types";
import { formatRelative } from "@/lib/format";
import { useLandlordReviews } from "@/hooks/use-api";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ReviewStatusBadge } from "@/components/listing/badges";
import { Stars } from "@/components/listing/rating";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";

/** Landlords see counts by status and the text of approved reviews only. */
export function LandlordReviews({ listingId }: { listingId: string }) {
  const q = useLandlordReviews(listingId);
  if (q.isPending) return <Skeleton className="h-48" />;
  if (q.error) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  const items = q.data.items;
  const counts = items.reduce<Record<ReviewStatus, number>>((acc, r) => ({ ...acc, [r.status]: acc[r.status] + 1 }), {
    PENDING: 0,
    APPROVED: 0,
    FLAGGED: 0,
    REJECTED: 0,
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Reviews</CardTitle>
        <CardDescription className="flex items-center gap-1">
          <ShieldCheck className="size-4 text-success" aria-hidden /> Every review is checked before it appears. Only live reviews count toward your rating.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {(["APPROVED", "PENDING", "FLAGGED", "REJECTED"] as const).map((s) => (
            <div key={s} className="rounded-lg border p-3">
              <dt>
                <ReviewStatusBadge status={s} />
              </dt>
              <dd className="mt-2 font-heading text-2xl font-bold tabular-nums">{counts[s]}</dd>
            </div>
          ))}
        </dl>
        {items.length === 0 ? (
          <EmptyState illustration="reviews" title="No reviews yet" description="Once students who stayed here review it, you'll see them here." />
        ) : (
          <ul className="space-y-3">
            {items
              .filter((r) => r.status === "APPROVED")
              .map((r) => (
                <li key={r.reviewId} className="space-y-1 rounded-lg border p-3">
                  <div className="flex items-center justify-between">
                    <Stars value={r.rating} />
                    <span className="text-sm text-muted-foreground">{formatRelative(r.createdAt)}</span>
                  </div>
                  <p>{r.text}</p>
                </li>
              ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
