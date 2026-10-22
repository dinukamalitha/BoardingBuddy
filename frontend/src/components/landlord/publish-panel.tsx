"use client";

import Link from "next/link";
import { CheckCircle2, Circle, EyeOff, Loader2, Rocket } from "lucide-react";
import { toast } from "sonner";
import type { Listing } from "@/lib/api/types";
import { ApiError, errorMessage } from "@/lib/api/client";
import { PHOTO_LIMITS } from "@/lib/validation";
import { useDeactivateListing, useLocationCheck, useMe, usePublishListing } from "@/hooks/use-api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ListingStatusBadge } from "@/components/listing/badges";

/** Mirrors the publish checks, in the order the Listing service runs them. */
export function PublishPanel({ listing }: { listing: Listing }) {
  const me = useMe();
  const check = useLocationCheck(listing.location);
  const publish = usePublishListing();
  const deactivate = useDeactivateListing();
  const readyPhotos = listing.photos.filter((p) => p.status === "READY" && p.altText.length >= 5).length;

  const steps = [
    { done: !!me.data?.phone, label: "Phone number on your profile", fix: <Link href="/account" className="underline">Add it</Link> },
    { done: readyPhotos >= PHOTO_LIMITS.minToPublish, label: `At least ${PHOTO_LIMITS.minToPublish} photos (${readyPhotos} added)` },
    { done: !!check.data?.withinServiceArea, label: "Pin within 2km of a university" },
  ];
  const allDone = steps.every((s) => s.done);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between gap-2">
          {listing.status === "ACTIVE" ? "Your room is live" : "Ready to publish?"}
          <ListingStatusBadge status={listing.status} />
        </CardTitle>
        <CardDescription>
          {listing.status === "ACTIVE"
            ? "Students within 2km can find it now."
            : "Your room appears only to students at nearby universities, so every enquiry is relevant."}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {listing.status !== "ACTIVE" ? (
          <ul className="space-y-2">
            {steps.map((s) => (
              <li key={s.label} className="flex items-start gap-2 text-sm">
                {s.done ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden /> : <Circle className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />}
                <span>
                  {s.label}
                  <span className="sr-only">{s.done ? " (done)" : " (to do)"}</span>
                  {!s.done && s.fix ? <> · {s.fix}</> : null}
                </span>
              </li>
            ))}
          </ul>
        ) : null}
        {listing.status === "ACTIVE" ? (
          <div className="flex flex-col gap-2">
            <Button asChild variant="outline">
              <Link href={`/listings/${listing.id}`}>View as a student</Link>
            </Button>
            <Button variant="ghost" onClick={() => deactivate.mutate(listing.id, { onSuccess: () => toast.success("Listing hidden. You can publish it again any time.") })} disabled={deactivate.isPending}>
              <EyeOff /> Hide listing
            </Button>
          </div>
        ) : (
          <Button
            className="w-full"
            disabled={publish.isPending}
            aria-describedby={!allDone ? "publish-hint" : undefined}
            onClick={() =>
              publish.mutate(listing.id, {
                onSuccess: () => toast.success("Your room is live and visible to students within 2km."),
                onError: (error) => toast.error(error instanceof ApiError ? error.problem.title : "Couldn't publish", { description: errorMessage(error) }),
              })
            }
          >
            {publish.isPending ? <Loader2 className="animate-spin" /> : <Rocket />}
            Publish listing
          </Button>
        )}
        {!allDone && listing.status !== "ACTIVE" ? (
          <p id="publish-hint" className="text-sm text-muted-foreground">
            Finish the steps above first. We&apos;ll tell you exactly what&apos;s missing if you try now.
          </p>
        ) : null}
      </CardContent>
    </Card>
  );
}
