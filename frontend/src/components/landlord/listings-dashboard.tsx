"use client";

import * as React from "react";
import Link from "next/link";
import { AlertTriangle, Eye, EyeOff, MoreHorizontal, Pencil, Plus, Rocket, Trash } from "lucide-react";
import { toast } from "sonner";
import type { Listing, ListingStatus } from "@/lib/api/types";
import { ApiError, errorMessage } from "@/lib/api/client";
import { formatRelative } from "@/lib/format";
import { useDeactivateListing, useDeleteListing, useMe, useMyListings, usePublishListing } from "@/hooks/use-api";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ListingImage } from "@/components/listing/listing-image";
import { ListingStatusBadge } from "@/components/listing/badges";
import { Price } from "@/components/listing/price";
import { RatingSummaryInline } from "@/components/listing/rating";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { PageHeader } from "@/components/shared/page-header";
import { PaginationControls } from "@/components/shared/pagination-controls";

type Filter = "ALL" | ListingStatus;

export function ListingsDashboard() {
  const [filter, setFilter] = React.useState<Filter>("ALL");
  const [page, setPage] = React.useState(0);
  const me = useMe();
  const listings = useMyListings({ status: filter === "ALL" ? undefined : filter, page, size: 10 });

  return (
    <div className="space-y-6">
      <PageHeader
        title="My listings"
        description="Publish your room in about 5 minutes. Only students at universities within 2km will see it."
        actions={
          <Button asChild>
            <Link href="/landlord/listings/new">
              <Plus /> Add a room
            </Link>
          </Button>
        }
      />
      {me.data && me.data.role === "LANDLORD" && !me.data.phone ? (
        <Alert variant="warning">
          <AlertTriangle aria-hidden />
          <AlertTitle>Add your phone number before publishing</AlertTitle>
          <AlertDescription>
            <p>
              Students need a way to reach you.{" "}
              <Link href="/account" className="font-medium underline">
                Update your profile
              </Link>
            </p>
          </AlertDescription>
        </Alert>
      ) : null}

      <Tabs
        value={filter}
        onValueChange={(v) => {
          setFilter(v as Filter);
          setPage(0);
        }}
      >
        <TabsList>
          <TabsTrigger value="ALL">All</TabsTrigger>
          <TabsTrigger value="ACTIVE">Live</TabsTrigger>
          <TabsTrigger value="DRAFT">Drafts</TabsTrigger>
          <TabsTrigger value="INACTIVE">Hidden</TabsTrigger>
        </TabsList>
      </Tabs>

      {listings.error ? (
        <ErrorState error={listings.error} onRetry={() => listings.refetch()} />
      ) : listings.isPending ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} className="h-28" />
          ))}
        </div>
      ) : listings.data.items.length === 0 ? (
        <EmptyState
          title={filter === "ALL" ? "You haven't listed a room yet" : "Nothing here"}
          description={filter === "ALL" ? "Add your first room. It takes about 5 minutes." : "Listings with this status will show here."}
          action={
            filter === "ALL" ? (
              <Button asChild>
                <Link href="/landlord/listings/new">Publish your room</Link>
              </Button>
            ) : null
          }
        />
      ) : (
        <>
          <ul className="space-y-3">
            {listings.data.items.map((l) => (
              <ListingRow key={l.id} listing={l} />
            ))}
          </ul>
          <PaginationControls page={page} totalPages={listings.data.totalPages} totalItems={listings.data.totalItems} label="listings" onPageChange={setPage} />
        </>
      )}
    </div>
  );
}

function ListingRow({ listing }: { listing: Listing }) {
  const publish = usePublishListing();
  const deactivate = useDeactivateListing();
  const remove = useDeleteListing();
  const cover = [...listing.photos].sort((a, b) => a.position - b.position).find((p) => p.status === "READY");
  const nearest = listing.nearbyUniversities[0];

  return (
    <li className="flex gap-4 rounded-lg border bg-card p-3 shadow-sm md:p-4">
      <Link href={`/landlord/listings/${listing.id}`} className="relative hidden aspect-[16/10] w-40 shrink-0 overflow-hidden rounded-md sm:block">
        <ListingImage src={cover?.url} alt={cover?.altText ?? listing.title} fill sizes="160px" />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <ListingStatusBadge status={listing.status} />
          <span className="text-sm text-muted-foreground">Updated {formatRelative(listing.updatedAt)}</span>
        </div>
        <h2 className="truncate font-heading text-lg font-semibold">
          <Link href={`/landlord/listings/${listing.id}`} className="hover:underline">
            {listing.title}
          </Link>
        </h2>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <Price money={listing.monthlyRent} />
          {listing.status === "ACTIVE" ? <RatingSummaryInline average={listing.rating.average} count={listing.rating.count} /> : null}
          {nearest ? <span className="text-sm text-muted-foreground">Near {nearest.name}</span> : null}
        </div>
      </div>
      <div className="flex shrink-0 items-start gap-1">
        <Button asChild variant="outline" size="sm" className="hidden md:inline-flex">
          <Link href={`/landlord/listings/${listing.id}`}>
            <Pencil /> Edit
          </Link>
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon-sm" aria-label={`More actions for ${listing.title}`}>
              <MoreHorizontal />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem asChild>
              <Link href={`/landlord/listings/${listing.id}`}>
                <Pencil /> Edit
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href={`/listings/${listing.id}`}>
                <Eye /> {listing.status === "ACTIVE" ? "View" : "Preview"}
              </Link>
            </DropdownMenuItem>
            {listing.status === "ACTIVE" ? (
              <DropdownMenuItem onClick={() => deactivate.mutate(listing.id, { onSuccess: () => toast.success("Listing hidden") })}>
                <EyeOff /> Hide listing
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem
                onClick={() =>
                  publish.mutate(listing.id, {
                    onSuccess: () => toast.success("Your room is live and visible to students within 2km."),
                    onError: (e) => toast.error(e instanceof ApiError ? e.problem.title : "Couldn't publish", { description: errorMessage(e) }),
                  })
                }
              >
                <Rocket /> Publish listing
              </DropdownMenuItem>
            )}
            {listing.status === "DRAFT" ? (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  variant="destructive"
                  onClick={() => remove.mutate({ id: listing.id, version: listing.version }, { onSuccess: () => toast.success("Draft deleted") })}
                >
                  <Trash /> Delete draft
                </DropdownMenuItem>
              </>
            ) : null}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </li>
  );
}
