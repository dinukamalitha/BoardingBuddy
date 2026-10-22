"use client";

import * as React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { BadgeCheck, BedDouble, CalendarDays, ChevronLeft, Eye, Navigation, Pencil, Receipt, Share2, Users, Wallet } from "lucide-react";
import { toast } from "sonner";
import type { Listing } from "@/lib/api/types";
import { ApiError } from "@/lib/api/client";
import { usersApi } from "@/lib/api/endpoints";
import { useAuth, useListing, useUniversities } from "@/hooks/use-api";
import { directionsUrl, walkMinutes } from "@/lib/geo";
import { formatDate, formatDistance, formatMoney, GENDER_POLICY_LABEL, pluralize, ROOM_TYPE_LABEL } from "@/lib/format";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { CampusMap } from "@/components/map/campus-map";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { ReviewsSection } from "@/components/reviews/reviews-section";
import { AmenityList } from "./amenity-icon";
import { ListingStatusBadge, NewBadge, VerifiedLandlordBadge } from "./badges";
import { DistanceChip } from "./distance-chip";
import { PhotoGallery } from "./photo-gallery";
import { Price } from "./price";
import { RatingSummaryInline } from "./rating";

const SEVEN_DAYS = 7 * 86_400_000;

export function ListingDetail({ listingId, initialListing }: { listingId: string; initialListing?: Listing }) {
  const { data: listing, error, isPending, refetch } = useListing(listingId, { initialData: initialListing });

  if (isPending) return <ListingDetailSkeleton />;
  if (error) {
    if (error instanceof ApiError && error.status === 404) {
      return (
        <div className="container-page py-16">
          <EmptyState
            title="This room isn't listed right now"
            description="It may have been let, or the landlord has hidden it. There are more rooms near campus."
            action={
              <Button asChild>
                <Link href="/search">Find rooms</Link>
              </Button>
            }
          />
        </div>
      );
    }
    return (
      <div className="container-page py-16">
        <ErrorState error={error} onRetry={() => refetch()} />
      </div>
    );
  }
  return <ListingDetailView listing={listing} />;
}

function ListingDetailView({ listing }: { listing: Listing }) {
  const { user, isAuthenticated, roles, token } = useAuth();
  const universities = useUniversities();
  const isOwner = user?.id === listing.landlordId;
  const nearest = listing.nearbyUniversities[0];
  const nearestLocation = universities.data?.find((u) => u.id === nearest?.universityId)?.location;
  const [mountedAt] = React.useState(() => Date.now());
  const isNew = !!listing.publishedAt && mountedAt - new Date(listing.publishedAt).getTime() < SEVEN_DAYS;

  // Public profile needs a signed-in caller; verification shows when available.
  const landlord = useQuery({
    queryKey: ["users", "public", listing.landlordId],
    queryFn: () => usersApi.get(token, listing.landlordId),
    enabled: isAuthenticated,
    staleTime: 10 * 60_000,
  });

  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: listing.title, url });
      else {
        await navigator.clipboard.writeText(url);
        toast.success("Link copied");
      }
    } catch {
      /* user cancelled */
    }
  };

  const facts = [
    { icon: BedDouble, label: "Room type", value: ROOM_TYPE_LABEL[listing.roomType] },
    { icon: Users, label: "Who can stay", value: GENDER_POLICY_LABEL[listing.genderPolicy] },
    { icon: BedDouble, label: "Beds", value: String(listing.capacity) },
    { icon: CalendarDays, label: "Available from", value: formatDate(listing.availableFrom) },
    { icon: Receipt, label: "Bills", value: listing.billsIncluded ? "Included in rent" : "Paid separately" },
    { icon: Wallet, label: "Deposit", value: listing.deposit ? formatMoney(listing.deposit) : "No deposit" },
  ];

  return (
    <article className="container-page space-y-8 py-6 md:py-10">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button asChild variant="ghost" size="sm" className="-ml-2">
          <Link href={nearest ? `/search?universityId=${nearest.universityId}` : "/search"}>
            <ChevronLeft /> {nearest ? `Rooms near ${nearest.name}` : "Back to search"}
          </Link>
        </Button>
        <div className="flex gap-2">
          {isOwner || roles.includes("ADMIN") ? (
            <Button asChild variant="outline" size="sm">
              <Link href={`/landlord/listings/${listing.id}`}>
                <Pencil /> Manage listing
              </Link>
            </Button>
          ) : null}
          <Button variant="outline" size="sm" onClick={share}>
            <Share2 /> Share
          </Button>
        </div>
      </div>

      {listing.status !== "ACTIVE" ? (
        <Alert variant="info">
          <Eye aria-hidden />
          <AlertTitle className="flex items-center gap-2">
            Preview <ListingStatusBadge status={listing.status} />
          </AlertTitle>
          <AlertDescription>Students can&apos;t see this listing until it&apos;s published.</AlertDescription>
        </Alert>
      ) : null}

      <PhotoGallery photos={listing.photos} title={listing.title} />

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-8">
          {/* The five facts lead: photo (above), price, distance, rating, verification */}
          <header className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              {isNew ? <NewBadge /> : null}
              {landlord.data?.verified ? <VerifiedLandlordBadge /> : null}
            </div>
            <h1 className="type-h1 text-balance">{listing.title}</h1>
            <p className="text-muted-foreground">{listing.city}</p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <Price money={listing.monthlyRent} size="lg" />
              {nearest ? <DistanceChip distanceM={nearest.distanceM} walkMinutes={walkMinutes(nearest.distanceM)} suffix={`from ${nearest.name}`} /> : null}
              <RatingSummaryInline average={listing.rating.average} count={listing.rating.count} />
            </div>
            {nearest ? (
              <p className="text-sm text-muted-foreground">
                {formatDistance(nearest.distanceM)} from the {nearest.name} main gate, about {walkMinutes(nearest.distanceM)} minutes on foot.
              </p>
            ) : null}
          </header>

          <section aria-labelledby="facts-heading">
            <h2 id="facts-heading" className="sr-only">
              Key facts
            </h2>
            <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {facts.map((f) => (
                <div key={f.label} className="rounded-lg border bg-card p-3 shadow-sm">
                  <dt className="flex items-center gap-1.5 text-sm text-muted-foreground">
                    <f.icon className="size-4" strokeWidth={1.5} aria-hidden /> {f.label}
                  </dt>
                  <dd className="mt-1 font-semibold tabular-nums">{f.value}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section aria-labelledby="about-heading" className="space-y-3">
            <h2 id="about-heading" className="type-h2">
              About this room
            </h2>
            <p className="leading-relaxed whitespace-pre-line">{listing.description}</p>
          </section>

          {listing.amenities?.length ? (
            <section aria-labelledby="amenities-heading" className="space-y-3">
              <h2 id="amenities-heading" className="type-h2">
                What&apos;s included
              </h2>
              <AmenityList amenities={listing.amenities} />
            </section>
          ) : null}

          <section aria-labelledby="location-heading" className="space-y-3">
            <h2 id="location-heading" className="type-h2">
              Location
            </h2>
            <p>
              {listing.addressLine}, {listing.city}
            </p>
            {nearest && nearestLocation ? (
              <CampusMap
                center={nearestLocation}
                centerLabel={nearest.name}
                pins={[{ id: listing.id, location: listing.location, label: listing.title }]}
                selectedId={listing.id}
                className="aspect-[16/10] w-full"
                ariaLabel={`Map showing this room ${formatDistance(nearest.distanceM)} from ${nearest.name}`}
              />
            ) : null}
            <h3 className="font-heading text-base font-semibold">Universities within 2km</h3>
            <ul className="divide-y rounded-lg border bg-card">
              {listing.nearbyUniversities.map((u) => (
                <li key={u.universityId} className="flex items-center justify-between gap-3 p-3">
                  <span>{u.name}</span>
                  <DistanceChip distanceM={u.distanceM} walkMinutes={walkMinutes(u.distanceM)} />
                </li>
              ))}
            </ul>
          </section>

          <Separator />
          <ReviewsSection listing={listing} />
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <Card>
            <CardContent className="space-y-4">
              <Price money={listing.monthlyRent} size="lg" />
              <ul className="space-y-1 text-sm text-muted-foreground">
                <li>{listing.billsIncluded ? "Bills included" : "Bills paid separately"}</li>
                <li>{listing.deposit ? `${formatMoney(listing.deposit)} deposit` : "No deposit"}</li>
                <li>Available from {formatDate(listing.availableFrom)}</li>
                <li>{pluralize(listing.capacity, "bed")}</li>
              </ul>
              <Button asChild className="w-full" size="lg">
                <a href={directionsUrl(listing.location)} target="_blank" rel="noopener noreferrer">
                  <Navigation /> Get directions
                </a>
              </Button>
              {landlord.data ? (
                <p className="flex items-center gap-2 text-sm">
                  Listed by <span className="font-semibold">{landlord.data.displayName}</span>
                  {landlord.data.verified ? <BadgeCheck className="size-4 text-success" aria-label="Verified" /> : null}
                </p>
              ) : null}
              <p className="text-sm text-muted-foreground">Visit before you pay a deposit, and bring a parent or friend.</p>
            </CardContent>
          </Card>
        </aside>
      </div>
    </article>
  );
}

export function ListingDetailSkeleton() {
  return (
    <div className="container-page space-y-6 py-10">
      <Skeleton className="aspect-[16/10] w-full md:aspect-[3/1]" />
      <Skeleton className="h-10 w-2/3" />
      <Skeleton className="h-6 w-1/2" />
      <div className="grid grid-cols-3 gap-3">
        <Skeleton className="h-20" />
        <Skeleton className="h-20" />
        <Skeleton className="h-20" />
      </div>
    </div>
  );
}
