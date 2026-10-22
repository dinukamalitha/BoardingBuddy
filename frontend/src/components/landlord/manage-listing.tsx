"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft, Eye } from "lucide-react";
import { toast } from "sonner";
import { ApiError } from "@/lib/api/client";
import { useListing, useUpdateListing } from "@/hooks/use-api";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { PageHeader } from "@/components/shared/page-header";
import { ListingForm } from "./listing-form";
import { LandlordReviews } from "./landlord-reviews";
import { PhotoManager } from "./photo-manager";
import { PublishPanel } from "./publish-panel";

const TABS = ["details", "photos", "reviews"] as const;
type Tab = (typeof TABS)[number];

export function ManageListing({ listingId }: { listingId: string }) {
  const params = useSearchParams();
  const router = useRouter();
  const tab = (TABS.find((t) => t === params.get("tab")) ?? "details") as Tab;
  const listing = useListing(listingId);
  const update = useUpdateListing(listingId);

  if (listing.isPending) return <Skeleton className="h-[600px]" />;
  if (listing.error) {
    if (listing.error instanceof ApiError && (listing.error.status === 404 || listing.error.status === 403)) {
      return (
        <EmptyState
          title="We couldn't find that listing"
          description="It may have been deleted, or it belongs to another account."
          action={
            <Button asChild>
              <Link href="/landlord">Back to my listings</Link>
            </Button>
          }
        />
      );
    }
    return <ErrorState error={listing.error} onRetry={() => listing.refetch()} />;
  }

  const l = listing.data;
  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2">
        <Link href="/landlord">
          <ChevronLeft /> My listings
        </Link>
      </Button>
      <PageHeader
        title={l.title}
        description={`${l.addressLine}, ${l.city}`}
        actions={
          <Button asChild variant="outline">
            <Link href={`/listings/${l.id}`}>
              <Eye /> {l.status === "ACTIVE" ? "View listing" : "Preview"}
            </Link>
          </Button>
        }
      />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Tabs value={tab} onValueChange={(v) => router.replace(`?tab=${v}`, { scroll: false })}>
          <TabsList>
            <TabsTrigger value="details">Details</TabsTrigger>
            <TabsTrigger value="photos">Photos ({l.photos.length})</TabsTrigger>
            <TabsTrigger value="reviews">Reviews</TabsTrigger>
          </TabsList>
          <TabsContent value="details">
            <ListingForm
              listing={l}
              submitLabel="Save changes"
              onSubmit={async (input) => {
                await update.mutateAsync({ patch: input, version: l.version });
                toast.success(l.status === "ACTIVE" ? "Saved. Students will see the changes within a minute." : "Saved");
              }}
            />
          </TabsContent>
          <TabsContent value="photos">
            <PhotoManager listing={l} />
          </TabsContent>
          <TabsContent value="reviews">
            <LandlordReviews listingId={l.id} />
          </TabsContent>
        </Tabs>
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <PublishPanel listing={l} />
        </aside>
      </div>
    </div>
  );
}
