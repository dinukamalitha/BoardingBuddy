"use client";

import * as React from "react";
import Link from "next/link";
import { Pencil, Trash } from "lucide-react";
import { toast } from "sonner";
import type { Review } from "@/lib/api/types";
import { formatRelative } from "@/lib/format";
import { useDeleteReview, useMyReviews, useUpdateReview } from "@/hooks/use-api";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Stars } from "@/components/listing/rating";
import { ReviewStatusBadge } from "@/components/listing/badges";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { ReviewForm } from "./review-form";

export function MyReviews() {
  const reviews = useMyReviews();
  const [editing, setEditing] = React.useState<Review | null>(null);
  const update = useUpdateReview();

  if (reviews.isPending) return <Skeleton className="h-64" />;
  if (reviews.error) return <ErrorState error={reviews.error} onRetry={() => reviews.refetch()} />;
  if (!reviews.data.items.length) {
    return (
      <EmptyState
        illustration="reviews"
        title="You haven't written a review yet"
        description="Lived near campus? Your review helps the next student choose."
        action={
          <Button asChild>
            <Link href="/search">Find your room</Link>
          </Button>
        }
      />
    );
  }

  return (
    <>
      <ul className="space-y-3">
        {reviews.data.items.map((r) => (
          <MyReviewItem key={r.id} review={r} onEdit={() => setEditing(r)} />
        ))}
      </ul>
      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Edit your review</DialogTitle>
          </DialogHeader>
          {editing ? (
            <ReviewForm
              submitLabel="Save and resubmit"
              defaultValues={{ rating: editing.rating, title: editing.title ?? "", text: editing.text, stayedFrom: editing.stayedFrom, stayedTo: editing.stayedTo }}
              onCancel={() => setEditing(null)}
              onSubmit={async (input) => {
                await update.mutateAsync({ id: editing.id, patch: input, version: editing.version });
                setEditing(null);
                toast.success("Saved. Your review is being checked again.");
              }}
            />
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}

function MyReviewItem({ review, onEdit }: { review: Review; onEdit: () => void }) {
  const remove = useDeleteReview();
  return (
    <li className="space-y-3 rounded-lg border bg-card p-4 shadow-sm md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Stars value={review.rating} />
          <span className="sr-only">{review.rating} out of 5</span>
          <ReviewStatusBadge status={review.status} />
        </div>
        <span className="text-sm text-muted-foreground">{formatRelative(review.createdAt)}</span>
      </div>
      {review.title ? <h2 className="font-semibold">{review.title}</h2> : null}
      <p className="leading-relaxed">{review.text}</p>
      {review.statusMessage ? <p className="text-sm text-muted-foreground">{review.statusMessage}</p> : null}
      <div className="flex flex-wrap gap-2">
        <Button asChild variant="link" size="sm" className="px-0">
          <Link href={`/listings/${review.listingId}`}>View room</Link>
        </Button>
        <span className="flex-1" />
        <Button variant="outline" size="sm" onClick={onEdit}>
          <Pencil /> Edit
        </Button>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="ghost" size="sm" className="text-destructive">
              <Trash /> Delete
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete this review?</AlertDialogTitle>
              <AlertDialogDescription>It will be removed from the room and the rating updated. You can write a new one later.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Keep it</AlertDialogCancel>
              <AlertDialogAction variant="destructive" onClick={() => remove.mutate(review.id, { onSuccess: () => toast.success("Review deleted") })}>
                Delete review
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </li>
  );
}
