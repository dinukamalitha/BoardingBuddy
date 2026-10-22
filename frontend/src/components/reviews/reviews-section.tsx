"use client";

import * as React from "react";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { Clock, PenLine } from "lucide-react";
import { toast } from "sonner";
import type { Listing, Review } from "@/lib/api/types";
import { formatMonth, formatRelative, pluralize } from "@/lib/format";
import { useAuth, useListingRating, useListingReviews, useMyReviews, useSubmitReview } from "@/hooks/use-api";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Stars } from "@/components/listing/rating";
import { TrustBadge } from "@/components/listing/badges";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { PaginationControls } from "@/components/shared/pagination-controls";
import { ReviewForm } from "./review-form";

export function ReviewsSection({ listing }: { listing: Listing }) {
  const [sort, setSort] = React.useState("createdAt,desc");
  const [page, setPage] = React.useState(0);
  const rating = useListingRating(listing.id);
  const reviews = useListingReviews(listing.id, { sort, page, size: 5 });

  return (
    <section aria-labelledby="reviews-heading" className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <h2 id="reviews-heading" className="type-h2">
            Reviews
          </h2>
          <TrustBadge label={rating.data?.count ? `${pluralize(rating.data.count, "review")}, all checked` : "Reviews checked"} />
        </div>
        <WriteReview listing={listing} />
      </div>

      <div className="grid gap-6 md:grid-cols-[240px_1fr]">
        <div>
          {rating.isPending ? (
            <Skeleton className="h-40" />
          ) : rating.data && rating.data.count > 0 ? (
            <div className="space-y-3 rounded-lg border bg-card p-4 shadow-sm">
              <div className="flex items-baseline gap-2">
                <span className="font-heading text-4xl font-extrabold tabular-nums">{rating.data.average?.toFixed(1)}</span>
                <span className="text-muted-foreground">out of 5</span>
              </div>
              <Stars value={rating.data.average ?? 0} size="size-5" />
              <p className="text-sm text-muted-foreground">{pluralize(rating.data.count, "review")}</p>
              <dl className="space-y-1.5">
                {(["5", "4", "3", "2", "1"] as const).map((star) => {
                  const n = rating.data.breakdown[star];
                  const pct = rating.data.count ? (n / rating.data.count) * 100 : 0;
                  return (
                    <div key={star} className="flex items-center gap-2 text-sm">
                      <dt className="w-12 shrink-0 tabular-nums">{star} star</dt>
                      <dd className="flex flex-1 items-center gap-2">
                        <span className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                          <span className="block h-full rounded-full bg-brand-amber" style={{ width: `${pct}%` }} />
                        </span>
                        <span className="w-6 text-right text-muted-foreground tabular-nums">{n}</span>
                      </dd>
                    </div>
                  );
                })}
              </dl>
            </div>
          ) : null}
        </div>

        <div className="space-y-4">
          {reviews.data && reviews.data.totalItems > 1 ? (
            <Select
              value={sort}
              onValueChange={(v) => {
                setSort(v);
                setPage(0);
              }}
            >
              <SelectTrigger size="sm" className="w-44" aria-label="Sort reviews">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="createdAt,desc">Newest first</SelectItem>
                <SelectItem value="rating,desc">Highest rated</SelectItem>
                <SelectItem value="rating,asc">Lowest rated</SelectItem>
              </SelectContent>
            </Select>
          ) : null}
          {reviews.error ? (
            <ErrorState error={reviews.error} onRetry={() => reviews.refetch()} />
          ) : reviews.isPending ? (
            <div className="space-y-3">
              <Skeleton className="h-28" />
              <Skeleton className="h-28" />
            </div>
          ) : reviews.data.items.length === 0 ? (
            <EmptyState illustration="reviews" title="No reviews yet" description="Lived here? Your review helps the next student decide." />
          ) : (
            <>
              <ul className="space-y-3">
                {reviews.data.items.map((r) => (
                  <ReviewCard key={r.id} review={r} />
                ))}
              </ul>
              <PaginationControls page={page} totalPages={reviews.data.totalPages} onPageChange={setPage} />
            </>
          )}
        </div>
      </div>
    </section>
  );
}

export function ReviewCard({ review }: { review: Review }) {
  return (
    <li className="space-y-2 rounded-lg border bg-card p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="flex items-center gap-2">
          <Stars value={review.rating} />
          <span className="sr-only">{review.rating} out of 5 stars</span>
          {review.title ? <span className="font-semibold">{review.title}</span> : null}
        </span>
        <time dateTime={review.createdAt} className="text-sm text-muted-foreground">
          {formatRelative(review.createdAt)}
        </time>
      </div>
      <p className="leading-relaxed">{review.text}</p>
      <p className="text-sm text-muted-foreground">
        {review.authorDisplayName}
        {review.stayedFrom ? ` · stayed ${formatMonth(review.stayedFrom)}${review.stayedTo ? ` to ${formatMonth(review.stayedTo)}` : ""}` : ""}
      </p>
    </li>
  );
}

function WriteReview({ listing }: { listing: Listing }) {
  const { isAuthenticated, roles, user } = useAuth();
  const [open, setOpen] = React.useState(false);
  const submit = useSubmitReview(listing.id);
  const mine = useMyReviews();
  const existing = mine.data?.items.find((r) => r.listingId === listing.id);

  if (!isAuthenticated) {
    return (
      <Button variant="outline" onClick={() => signIn(undefined, { callbackUrl: window.location.href })}>
        <PenLine /> Sign in to write a review
      </Button>
    );
  }
  if (!roles.includes("STUDENT") || user?.id === listing.landlordId || listing.status !== "ACTIVE") return null;

  if (existing) {
    return existing.status === "APPROVED" ? (
      <Button asChild variant="outline">
        <Link href="/my-reviews">Edit your review</Link>
      </Button>
    ) : (
      <Alert className="max-w-sm">
        <Clock aria-hidden />
        <AlertTitle>Your review is being checked</AlertTitle>
        <AlertDescription>{existing.statusMessage ?? "It will appear soon."}</AlertDescription>
      </Alert>
    );
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <PenLine /> Write a review
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Review this room</DialogTitle>
          <DialogDescription className="line-clamp-1">{listing.title}</DialogDescription>
        </DialogHeader>
        <ReviewForm
          onCancel={() => setOpen(false)}
          onSubmit={async (input) => {
            const review = await submit.mutateAsync(input);
            setOpen(false);
            toast.success("Thanks! Your review is being checked.", { description: review.statusMessage ?? "It will appear soon." });
          }}
        />
      </DialogContent>
    </Dialog>
  );
}
