import type { Metadata } from "next";
import { Suspense } from "react";
import { getPublicListing } from "@/lib/api/server";
import { formatMoney } from "@/lib/format";
import { ListingDetail, ListingDetailSkeleton } from "@/components/listing/listing-detail";

export async function generateMetadata({ params }: PageProps<"/listings/[listingId]">): Promise<Metadata> {
  const { listingId } = await params;
  const result = await getPublicListing(listingId);
  if (!("listing" in result)) return { title: "Room" };
  const { listing } = result;
  const nearest = listing.nearbyUniversities[0];
  const cover = [...listing.photos].sort((a, b) => a.position - b.position)[0];
  const description = `${formatMoney(listing.monthlyRent)} / month${nearest ? ` · ${nearest.distanceM}m from ${nearest.name}` : ""}. ${listing.description.slice(0, 120)}`;
  return {
    title: listing.title,
    description,
    openGraph: { title: listing.title, description, images: cover?.url?.startsWith("http") ? [{ url: cover.url, alt: cover.altText }] : undefined },
  };
}

/**
 * Public listings render on the server from a cached, anonymous read (good for
 * sharing and search engines). Drafts and hidden listings fall through to the
 * client, which retries with the owner's token for a preview.
 */
export default function ListingPage({ params }: PageProps<"/listings/[listingId]">) {
  return (
    <Suspense fallback={<ListingDetailSkeleton />}>
      <ListingLoader params={params} />
    </Suspense>
  );
}

async function ListingLoader({ params }: Pick<PageProps<"/listings/[listingId]">, "params">) {
  const { listingId } = await params;
  const result = await getPublicListing(listingId);
  return <ListingDetail listingId={listingId} initialListing={"listing" in result ? result.listing : undefined} />;
}
